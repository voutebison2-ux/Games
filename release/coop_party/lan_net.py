"""
LAN Co-Op Game Networking System (lan_net.py)
=============================================
A unified, zero-dependency Python networking engine for building multiplayer
co-op games and sharing data/files across all PCs on a Local Area Network (LAN).

Supported Topologies (All 3):
  1. MODE_HOST_CLIENT ("host_client"):
     Any PC can host a game lobby or auto-discover and join an existing host.
  2. MODE_DEDICATED ("dedicated"):
     One PC runs as a central authoritative server; other PCs connect as clients.
  3. MODE_MESH ("mesh"):
     Pure Peer-to-Peer (P2P) mesh where every PC auto-discovers and connects
     directly to every other PC with no central host required.

Core Features (All 4):
  1. Automatic LAN Discovery (UDP broadcast beacon — zero IP typing needed)
  2. Real-Time State Synchronization (Dual-transport: fast UDP for positions/inputs
     + reliable length-prefixed TCP for events/RPCs)
  3. Lobby / Room Management & Chat (rooms, player lists, ready states, chat)
  4. File & Asset Transfer (chunked TCP transfer with SHA-256 verification)
"""

import base64
import hashlib
import json
import os
import socket
import struct
import threading
import time
import uuid
from typing import Any, Callable, Dict, List, Optional, Tuple


# ---------------------------------------------------------------------------
# Constants & Modes
# ---------------------------------------------------------------------------
MODE_HOST_CLIENT = "host_client"
MODE_DEDICATED = "dedicated"
MODE_MESH = "mesh"

DEFAULT_DISCOVERY_PORT = 54545
DEFAULT_TCP_PORT = 54546
DEFAULT_UDP_PORT = 54547

DISCOVERY_INTERVAL = 1.5      # Seconds between LAN UDP discovery beacons
PEER_TIMEOUT = 6.0            # Seconds before an unseen LAN beacon expires
STATE_SYNC_RATE = 0.033       # ~30 Hz default real-time state broadcast interval
FILE_CHUNK_SIZE = 32 * 1024   # 32 KB per file chunk over TCP


def get_local_ip() -> str:
    """Detect the primary LAN IPv4 address of this PC."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            # Does not actually send packets, just resolves local interface route
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        try:
            return socket.gethostbyname(socket.gethostname())
        except Exception:
            return "127.0.0.1"


# ---------------------------------------------------------------------------
# Internal TCP Connection Wrapper (Length-Prefixed JSON Framing)
# ---------------------------------------------------------------------------
class _PeerConnection:
    """Manages a reliable TCP connection to a remote PC (peer, host, or client)."""

    def __init__(
        self,
        sock: socket.socket,
        addr: Tuple[str, int],
        on_message: Callable[[ "_PeerConnection", Dict[str, Any]], None],
        on_disconnect: Callable[["_PeerConnection"], None],
    ):
        self.sock = sock
        self.addr = addr
        self.peer_id: Optional[str] = None
        self.peer_name: str = f"{addr[0]}:{addr[1]}"
        self.udp_port: Optional[int] = None
        self.room: str = "lobby"
        self.ready: bool = False
        self.on_message = on_message
        self.on_disconnect = on_disconnect
        self._send_lock = threading.Lock()
        self.alive = True

        self._thread = threading.Thread(target=self._recv_loop, daemon=True)
        self._thread.start()

    def send(self, payload: Dict[str, Any]) -> bool:
        """Send a length-prefixed JSON dictionary reliably over TCP."""
        if not self.alive:
            return False
        try:
            raw = json.dumps(payload).encode("utf-8")
            header = struct.pack("!I", len(raw))
            with self._send_lock:
                self.sock.sendall(header + raw)
            return True
        except Exception:
            self.close()
            return False

    def _recv_exact(self, num_bytes: int) -> Optional[bytes]:
        buf = bytearray()
        while len(buf) < num_bytes and self.alive:
            try:
                chunk = self.sock.recv(num_bytes - len(buf))
                if not chunk:
                    return None
                buf.extend(chunk)
            except Exception:
                return None
        return bytes(buf)

    def _recv_loop(self) -> None:
        try:
            while self.alive:
                header = self._recv_exact(4)
                if not header:
                    break
                (msg_len,) = struct.unpack("!I", header)
                if msg_len <= 0 or msg_len > 64 * 1024 * 1024:
                    break
                body = self._recv_exact(msg_len)
                if not body:
                    break
                try:
                    msg = json.loads(body.decode("utf-8"))
                    self.on_message(self, msg)
                except Exception:
                    continue
        finally:
            self.close()

    def close(self) -> None:
        if not self.alive:
            return
        self.alive = False
        try:
            self.sock.close()
        except Exception:
            pass
        self.on_disconnect(self)


# ---------------------------------------------------------------------------
# Main LAN Network Node
# ---------------------------------------------------------------------------
class LANNode:
    """
    Universal LAN Node that can operate in any of the 3 modes:
      - MODE_HOST_CLIENT ("host_client"): Host a game or join a discovered host
      - MODE_DEDICATED ("dedicated"): Run as a central server or connect as client
      - MODE_MESH ("mesh"): Automatic P2P mesh where all PCs connect to all PCs
    """

    def __init__(
        self,
        name: Optional[str] = None,
        mode: str = MODE_MESH,
        role: str = "auto",  # "host", "client", "server", or "peer" / "auto"
        game_id: str = "LAN_COOP_SYSTEM",
        discovery_port: int = DEFAULT_DISCOVERY_PORT,
        tcp_port: int = 0,   # 0 = auto-assign free port (or use DEFAULT_TCP_PORT)
        udp_port: int = 0,   # 0 = auto-assign free port
        download_dir: str = "received_assets",
    ):
        self.node_id = str(uuid.uuid4())[:8]
        self.name = name or f"{socket.gethostname()}-{self.node_id[:4]}"
        self.mode = mode
        self.role = role
        self.game_id = game_id
        self.local_ip = get_local_ip()
        self.discovery_port = discovery_port
        self.download_dir = os.path.abspath(download_dir)
        os.makedirs(self.download_dir, exist_ok=True)

        # Room / Lobby state
        self.current_room = "MainLobby"
        self.lobby_name = f"{self.name}'s Game"
        self.ready = False
        self.lobby_metadata: Dict[str, Any] = {"game": "Co-Op Hub", "max_players": 16}

        # Real-time state synchronization
        self._state_lock = threading.Lock()
        self.my_state: Dict[str, Any] = {}
        # world_state maps peer_id -> {"name": str, "state": dict, "updated_at": float}
        self.world_state: Dict[str, Dict[str, Any]] = {}
        self._udp_seq = 0
        self._peer_udp_seq: Dict[str, int] = {}

        # Connections & Discovery tables
        self._conn_lock = threading.Lock()
        # peer_id -> _PeerConnection
        self.connections: Dict[str, _PeerConnection] = {}
        # Outgoing pending or unlabeled connections
        self._unregistered_conns: List[_PeerConnection] = []
        # Discovered nodes on LAN: node_id -> info dict
        self.discovered_nodes: Dict[str, Dict[str, Any]] = {}

        # Incoming file transfer assembly: transfer_id -> dict
        self._incoming_files: Dict[str, Dict[str, Any]] = {}

        # Event callbacks Dictionary: event_name -> list of functions
        self._callbacks: Dict[str, List[Callable[..., None]]] = {
            "peer_discovered": [],
            "peer_joined": [],
            "peer_left": [],
            "chat": [],
            "event": [],
            "state_updated": [],
            "lobby_updated": [],
            "file_progress": [],
            "file_received": [],
            "log": [],
        }

        # Sockets
        self._running = False
        self._tcp_sock: Optional[socket.socket] = None
        self._udp_sock: Optional[socket.socket] = None
        self._disc_sock: Optional[socket.socket] = None
        self.tcp_port = tcp_port
        self.udp_port = udp_port

    # -----------------------------------------------------------------------
    # Event Subscription API
    # -----------------------------------------------------------------------
    def on(self, event_name: str, callback: Callable[..., None]) -> None:
        """
        Register an event listener.
        Events:
          - 'peer_discovered'(node_info_dict)
          - 'peer_joined'(peer_id, peer_name)
          - 'peer_left'(peer_id, peer_name)
          - 'chat'(sender_id, sender_name, room, text)
          - 'event'(sender_id, event_type, data_dict)
          - 'state_updated'(peer_id, state_dict)
          - 'lobby_updated'(roster_list)
          - 'file_progress'(filename, received_chunks, total_chunks, sender_name)
          - 'file_received'(saved_filepath, sender_name)
          - 'log'(message_str)
        """
        if event_name not in self._callbacks:
            self._callbacks[event_name] = []
        self._callbacks[event_name].append(callback)

    def _emit(self, event_name: str, *args: Any) -> None:
        for cb in self._callbacks.get(event_name, []):
            try:
                cb(*args)
            except Exception as exc:
                if event_name != "log":
                    self._log(f"Callback error in '{event_name}': {exc}")

    def _log(self, msg: str) -> None:
        self._emit("log", f"[{self.name}] {msg}")

    # -----------------------------------------------------------------------
    # Lifecycle: Start & Stop
    # -----------------------------------------------------------------------
    def start(self) -> None:
        """Start TCP server, fast UDP channel, LAN discovery, and sync loops."""
        if self._running:
            return
        self._running = True

        # 1. Start Reliable TCP Server
        self._tcp_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._tcp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._tcp_sock.bind(("0.0.0.0", self.tcp_port))
        self._tcp_sock.listen(32)
        self.tcp_port = self._tcp_sock.getsockname()[1]

        # 2. Start Fast Real-Time UDP Socket
        self._udp_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self._udp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._udp_sock.bind(("0.0.0.0", self.udp_port))
        self.udp_port = self._udp_sock.getsockname()[1]

        # 3. Start UDP Broadcast Discovery Socket (SO_REUSEADDR allows multiple instances on 1 PC)
        self._disc_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self._disc_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            self._disc_sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        except Exception:
            pass
        try:
            self._disc_sock.bind(("0.0.0.0", self.discovery_port))
        except Exception as exc:
            self._log(f"Discovery bind note (port {self.discovery_port}): {exc}")

        # Seed own state in world_state
        with self._state_lock:
            self.world_state[self.node_id] = {
                "name": self.name,
                "state": dict(self.my_state),
                "updated_at": time.time(),
            }

        # Launch background threads
        threading.Thread(target=self._tcp_accept_loop, daemon=True).start()
        threading.Thread(target=self._udp_recv_loop, daemon=True).start()
        threading.Thread(target=self._discovery_recv_loop, daemon=True).start()
        threading.Thread(target=self._discovery_broadcast_loop, daemon=True).start()
        threading.Thread(target=self._state_sync_loop, daemon=True).start()

        self._log(
            f"Started ({self.mode.upper()} / role={self.role}) on {self.local_ip} "
            f"[TCP:{self.tcp_port} UDP:{self.udp_port} DISC:{self.discovery_port}]"
        )

    def stop(self) -> None:
        """Cleanly shut down all sockets and peer connections."""
        self._running = False
        with self._conn_lock:
            conns = list(self.connections.values()) + list(self._unregistered_conns)
        for c in conns:
            c.close()
        for s in (self._tcp_sock, self._udp_sock, self._disc_sock):
            if s:
                try:
                    s.close()
                except Exception:
                    pass
        self._log("Stopped network node.")

    # -----------------------------------------------------------------------
    # Topology Configuration Helpers
    # -----------------------------------------------------------------------
    def host_lobby(self, lobby_name: Optional[str] = None, game_title: str = "Co-Op Game") -> None:
        """Configure this PC as a Host in MODE_HOST_CLIENT."""
        self.mode = MODE_HOST_CLIENT
        self.role = "host"
        if lobby_name:
            self.lobby_name = lobby_name
        self.lobby_metadata["game"] = game_title
        self._log(f"Hosting lobby '{self.lobby_name}' ({game_title}) on {self.local_ip}:{self.tcp_port}")
        self._broadcast_lobby_roster()

    def start_dedicated_server(self, server_name: str = "Dedicated LAN Server") -> None:
        """Configure this PC as a Central Dedicated Server in MODE_DEDICATED."""
        self.mode = MODE_DEDICATED
        self.role = "server"
        self.lobby_name = server_name
        self._log(f"Running as Dedicated Central Server '{server_name}' on {self.local_ip}:{self.tcp_port}")

    def enable_mesh_mode(self) -> None:
        """Switch to Pure P2P Mesh mode where all discovered PCs auto-connect."""
        self.mode = MODE_MESH
        self.role = "peer"
        self._log("Switched to Pure P2P Mesh mode (auto-connecting to all LAN peers).")

    def connect_to(self, ip: str, tcp_port: int) -> bool:
        """Manually or automatically connect to a remote PC (Host, Dedicated Server, or Mesh Peer)."""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(4.0)
            sock.connect((ip, int(tcp_port)))
            sock.settimeout(None)
            conn = _PeerConnection(sock, (ip, int(tcp_port)), self._on_tcp_message, self._on_peer_disconnect)
            with self._conn_lock:
                self._unregistered_conns.append(conn)
            # Send initial handshake
            conn.send({
                "type": "handshake",
                "node_id": self.node_id,
                "name": self.name,
                "udp_port": self.udp_port,
                "tcp_port": self.tcp_port,
                "mode": self.mode,
                "role": self.role,
                "room": self.current_room,
                "ready": self.ready,
            })
            return True
        except Exception as exc:
            self._log(f"Connection to {ip}:{tcp_port} failed: {exc}")
            return False

    def join_discovered_node(self, target_node_id: str) -> bool:
        """Join a discovered Host or Dedicated Server by its node_id."""
        info = self.discovered_nodes.get(target_node_id)
        if not info:
            self._log(f"Node {target_node_id} not found in discovery table.")
            return False
        if self.mode == MODE_HOST_CLIENT:
            self.role = "client"
        elif self.mode == MODE_DEDICATED:
            self.role = "client"
        return self.connect_to(info["ip"], info["tcp_port"])

    # -----------------------------------------------------------------------
    # Feature 1: Automatic LAN Discovery (UDP Broadcast)
    # -----------------------------------------------------------------------
    def _discovery_broadcast_loop(self) -> None:
        while self._running:
            beacon = {
                "magic": "LAN_NET_BEACON_V1",
                "game_id": self.game_id,
                "node_id": self.node_id,
                "name": self.name,
                "ip": self.local_ip,
                "tcp_port": self.tcp_port,
                "udp_port": self.udp_port,
                "mode": self.mode,
                "role": self.role,
                "lobby_name": self.lobby_name,
                "room": self.current_room,
                "player_count": len(self.connections) + 1,
                "metadata": self.lobby_metadata,
                "ts": time.time(),
            }
            raw = json.dumps(beacon).encode("utf-8")
            targets = [("255.255.255.255", self.discovery_port), ("127.0.0.1", self.discovery_port)]
            # Also compute subnet broadcast (e.g. 192.168.1.255)
            parts = self.local_ip.split(".")
            if len(parts) == 4 and parts[0] != "127":
                subnet_bcast = f"{parts[0]}.{parts[1]}.{parts[2]}.255"
                targets.append((subnet_bcast, self.discovery_port))

            for addr in set(targets):
                try:
                    if self._disc_sock:
                        self._disc_sock.sendto(raw, addr)
                except Exception:
                    pass

            # Prune expired discovered nodes
            now = time.time()
            expired = [
                nid for nid, info in list(self.discovered_nodes.items())
                if now - info.get("last_seen", 0) > PEER_TIMEOUT
            ]
            for nid in expired:
                self.discovered_nodes.pop(nid, None)

            time.sleep(DISCOVERY_INTERVAL)

    def _discovery_recv_loop(self) -> None:
        while self._running and self._disc_sock:
            try:
                data, addr = self._disc_sock.recvfrom(4096)
                msg = json.loads(data.decode("utf-8"))
                if msg.get("magic") != "LAN_NET_BEACON_V1":
                    continue
                if msg.get("game_id") != self.game_id:
                    continue
                remote_id = msg.get("node_id")
                if not remote_id or remote_id == self.node_id:
                    continue

                # Use actual packet source IP if not loopback
                sender_ip = addr[0]
                if sender_ip == "127.0.0.1" or sender_ip == "0.0.0.0":
                    sender_ip = msg.get("ip", "127.0.0.1")

                msg["ip"] = sender_ip
                msg["last_seen"] = time.time()
                is_new = remote_id not in self.discovered_nodes
                self.discovered_nodes[remote_id] = msg

                if is_new:
                    self._emit("peer_discovered", msg)

                # Automatic connection logic depending on topology mode:
                self._evaluate_auto_connect(msg)
            except Exception:
                if not self._running:
                    break

    def _evaluate_auto_connect(self, beacon: Dict[str, Any]) -> None:
        remote_id = beacon["node_id"]
        with self._conn_lock:
            if remote_id in self.connections:
                return

        # 1. MESH MODE: Connect automatically if our node_id < remote_id (prevents duplicate connections)
        if self.mode == MODE_MESH and beacon.get("mode") == MODE_MESH:
            if self.node_id < remote_id:
                self.connect_to(beacon["ip"], beacon["tcp_port"])

        # 2. DEDICATED MODE: If we are a client with no connections, auto-connect to a discovered dedicated server
        elif self.mode == MODE_DEDICATED and self.role == "client":
            with self._conn_lock:
                has_server = len(self.connections) > 0
            if not has_server and beacon.get("role") == "server":
                self.connect_to(beacon["ip"], beacon["tcp_port"])

        # 3. HOST-CLIENT MODE: If role=="auto_client" and not connected, auto-join first discovered host
        elif self.mode == MODE_HOST_CLIENT and self.role == "auto_client":
            with self._conn_lock:
                has_host = len(self.connections) > 0
            if not has_host and beacon.get("role") == "host":
                self.connect_to(beacon["ip"], beacon["tcp_port"])

    def get_discovered_lobbies(self) -> List[Dict[str, Any]]:
        """Return list of currently active PCs/lobbies discovered on the LAN."""
        return list(self.discovered_nodes.values())

    # -----------------------------------------------------------------------
    # Feature 2: Real-Time State Sync (Fast UDP + Authoritative Relay)
    # -----------------------------------------------------------------------
    def set_my_state(self, state_updates: Dict[str, Any]) -> None:
        """
        Update this PC's real-time game state (e.g., player x, y, vx, vy, hp, score).
        Automatically broadcast at ~30Hz over UDP to all peers/clients.
        """
        with self._state_lock:
            self.my_state.update(state_updates)
            self.world_state[self.node_id] = {
                "name": self.name,
                "state": dict(self.my_state),
                "updated_at": time.time(),
            }

    def get_world_state(self) -> Dict[str, Dict[str, Any]]:
        """
        Return a snapshot of all players/PCs' states in the game:
        { peer_id: {"name": str, "state": dict, "updated_at": float}, ... }
        """
        with self._state_lock:
            return {k: dict(v) for k, v in self.world_state.items()}

    def _state_sync_loop(self) -> None:
        while self._running:
            time.sleep(STATE_SYNC_RATE)
            with self._state_lock:
                if not self.my_state:
                    continue
                current_state = dict(self.my_state)

            self._udp_seq += 1
            packet = {
                "t": "state",
                "id": self.node_id,
                "n": self.name,
                "room": self.current_room,
                "seq": self._udp_seq,
                "s": current_state,
            }
            self._send_udp_to_all(packet)

    def _send_udp_to_all(self, packet: Dict[str, Any], exclude_id: Optional[str] = None) -> None:
        if not self._udp_sock:
            return
        raw = json.dumps(packet).encode("utf-8")
        with self._conn_lock:
            peers = list(self.connections.values())
        for p in peers:
            if p.peer_id == exclude_id or not p.udp_port:
                continue
            try:
                self._udp_sock.sendto(raw, (p.addr[0], p.udp_port))
            except Exception:
                pass

    def _udp_recv_loop(self) -> None:
        while self._running and self._udp_sock:
            try:
                data, _ = self._udp_sock.recvfrom(16384)
                msg = json.loads(data.decode("utf-8"))
                if msg.get("t") != "state":
                    continue
                sender_id = msg.get("id")
                if not sender_id or sender_id == self.node_id:
                    continue

                seq = msg.get("seq", 0)
                last_seq = self._peer_udp_seq.get(sender_id, -1)
                if seq <= last_seq and (last_seq - seq) < 1000:
                    continue  # Ignore out-of-order UDP packet
                self._peer_udp_seq[sender_id] = seq

                state_data = msg.get("s", {})
                sender_name = msg.get("n", sender_id)
                with self._state_lock:
                    self.world_state[sender_id] = {
                        "name": sender_name,
                        "state": state_data,
                        "updated_at": time.time(),
                    }
                self._emit("state_updated", sender_id, state_data)

                # If we are the Host or Dedicated Server, relay this player's UDP state to all other clients
                if self._is_relay_hub():
                    self._send_udp_to_all(msg, exclude_id=sender_id)
            except Exception:
                if not self._running:
                    break

    # -----------------------------------------------------------------------
    # Feature 3: Lobby / Room Management, Chat & Custom Game Events
    # -----------------------------------------------------------------------
    def join_room(self, room_name: str) -> None:
        """Switch to a named game room/lobby and notify connected PCs."""
        self.current_room = room_name
        self._broadcast_tcp({
            "type": "room_change",
            "sender_id": self.node_id,
            "sender_name": self.name,
            "room": room_name,
            "ready": self.ready,
        })
        self._broadcast_lobby_roster()

    def set_ready(self, is_ready: bool) -> None:
        """Set player ready status in the lobby."""
        self.ready = is_ready
        self._broadcast_tcp({
            "type": "room_change",
            "sender_id": self.node_id,
            "sender_name": self.name,
            "room": self.current_room,
            "ready": self.ready,
        })
        self._broadcast_lobby_roster()

    def send_chat(self, text: str, room_only: bool = False) -> None:
        """Send a chat message to all connected PCs (or current room only)."""
        msg = {
            "type": "chat",
            "sender_id": self.node_id,
            "sender_name": self.name,
            "room": self.current_room if room_only else "*",
            "text": text,
            "ts": time.time(),
        }
        self._broadcast_tcp(msg)
        self._emit("chat", self.node_id, self.name, self.current_room, text)

    def send_event(self, event_type: str, data: Optional[Dict[str, Any]] = None, target_peer_id: Optional[str] = None) -> None:
        """
        Send a reliable game event / RPC over TCP (e.g., 'spawn_enemy', 'player_hit',
        'start_match', 'collect_item').
        If target_peer_id is None, broadcasts to all connected PCs.
        """
        msg = {
            "type": "game_event",
            "sender_id": self.node_id,
            "sender_name": self.name,
            "room": self.current_room,
            "event_type": event_type,
            "data": data or {},
            "target_id": target_peer_id,
        }
        if target_peer_id:
            with self._conn_lock:
                target_conn = self.connections.get(target_peer_id)
            if target_conn:
                target_conn.send(msg)
                return
        self._broadcast_tcp(msg)

    def get_roster(self) -> List[Dict[str, Any]]:
        """Return list of all connected players including self."""
        roster = [{
            "peer_id": self.node_id,
            "name": self.name,
            "room": self.current_room,
            "ready": self.ready,
            "role": self.role,
            "is_self": True,
        }]
        with self._conn_lock:
            for pid, conn in self.connections.items():
                roster.append({
                    "peer_id": pid,
                    "name": conn.peer_name,
                    "room": conn.room,
                    "ready": conn.ready,
                    "role": "peer",
                    "is_self": False,
                })
        return roster

    # -----------------------------------------------------------------------
    # Feature 4: File & Asset Transfer (Chunked TCP + SHA-256 Verification)
    # -----------------------------------------------------------------------
    def send_file(self, filepath: str, target_peer_id: Optional[str] = None) -> bool:
        """
        Transfer any file (game script, sprite, map, audio, config) to a specific PC
        or broadcast to all connected PCs on the network.
        Runs asynchronously in a background thread so gameplay never freezes.
        """
        if not os.path.isfile(filepath):
            self._log(f"File not found: {filepath}")
            return False

        threading.Thread(
            target=self._send_file_worker,
            args=(filepath, target_peer_id),
            daemon=True,
        ).start()
        return True

    def _send_file_worker(self, filepath: str, target_peer_id: Optional[str]) -> None:
        try:
            filename = os.path.basename(filepath)
            filesize = os.path.getsize(filepath)
            sha256 = hashlib.sha256()
            chunks: List[str] = []

            with open(filepath, "rb") as f:
                while True:
                    buf = f.read(FILE_CHUNK_SIZE)
                    if not buf:
                        break
                    sha256.update(buf)
                    chunks.append(base64.b64encode(buf).decode("ascii"))

            total_chunks = max(1, len(chunks))
            transfer_id = str(uuid.uuid4())[:10]
            digest = sha256.hexdigest()

            start_msg = {
                "type": "file_start",
                "transfer_id": transfer_id,
                "sender_id": self.node_id,
                "sender_name": self.name,
                "filename": filename,
                "filesize": filesize,
                "total_chunks": total_chunks,
                "sha256": digest,
                "target_id": target_peer_id,
            }
            self._route_message(start_msg, target_peer_id)

            if not chunks:
                chunks = [""]  # Handle 0-byte empty file cleanly

            for idx, b64_data in enumerate(chunks):
                chunk_msg = {
                    "type": "file_chunk",
                    "transfer_id": transfer_id,
                    "sender_id": self.node_id,
                    "sender_name": self.name,
                    "chunk_index": idx,
                    "total_chunks": total_chunks,
                    "data": b64_data,
                    "target_id": target_peer_id,
                }
                self._route_message(chunk_msg, target_peer_id)

            end_msg = {
                "type": "file_end",
                "transfer_id": transfer_id,
                "sender_id": self.node_id,
                "sender_name": self.name,
                "filename": filename,
                "sha256": digest,
                "target_id": target_peer_id,
            }
            self._route_message(end_msg, target_peer_id)
            self._log(f"Sent file '{filename}' ({filesize} bytes) across LAN.")
        except Exception as exc:
            self._log(f"File transfer failed for {filepath}: {exc}")

    def _route_message(self, msg: Dict[str, Any], target_peer_id: Optional[str]) -> None:
        if target_peer_id:
            with self._conn_lock:
                conn = self.connections.get(target_peer_id)
            if conn:
                conn.send(msg)
                return
        self._broadcast_tcp(msg)

    # -----------------------------------------------------------------------
    # Internal TCP Handling & Relay Logic
    # -----------------------------------------------------------------------
    def _is_relay_hub(self) -> bool:
        """Return True if this node acts as a central hub (Host or Dedicated Server)."""
        if self.mode == MODE_DEDICATED and self.role == "server":
            return True
        if self.mode == MODE_HOST_CLIENT and self.role == "host":
            return True
        return False

    def _tcp_accept_loop(self) -> None:
        while self._running and self._tcp_sock:
            try:
                client_sock, addr = self._tcp_sock.accept()
                conn = _PeerConnection(
                    client_sock,
                    addr,
                    self._on_tcp_message,
                    self._on_peer_disconnect,
                )
                with self._conn_lock:
                    self._unregistered_conns.append(conn)
            except Exception:
                if not self._running:
                    break

    def _broadcast_tcp(self, msg: Dict[str, Any], exclude_id: Optional[str] = None) -> None:
        with self._conn_lock:
            conns = list(self.connections.values())
        for c in conns:
            if c.peer_id != exclude_id:
                c.send(msg)

    def _broadcast_lobby_roster(self) -> None:
        roster = self.get_roster()
        self._emit("lobby_updated", roster)
        if self._is_relay_hub():
            self._broadcast_tcp({
                "type": "roster_sync",
                "sender_id": self.node_id,
                "roster": roster,
            })

    def _on_tcp_message(self, conn: _PeerConnection, msg: Dict[str, Any]) -> None:
        mtype = msg.get("type")

        # 1. Handshake registration
        if mtype == "handshake":
            remote_id = msg.get("node_id")
            if not remote_id or remote_id == self.node_id:
                conn.close()
                return

            conn.peer_id = remote_id
            conn.peer_name = msg.get("name", remote_id)
            conn.udp_port = msg.get("udp_port")
            conn.room = msg.get("room", "MainLobby")
            conn.ready = msg.get("ready", False)

            dup_to_close = None
            reject_new = False
            with self._conn_lock:
                if conn in self._unregistered_conns:
                    self._unregistered_conns.remove(conn)
                if remote_id in self.connections and self.connections[remote_id] is not conn:
                    # Deterministic tie-breaker so simultaneous connects keep the same socket on both sides:
                    # The socket initiated by the lexicographically smaller node_id always wins.
                    new_conn_wins = (self.node_id < remote_id) == bool(msg.get("is_ack"))
                    if not new_conn_wins:
                        conn.peer_id = None  # Avoid triggering peer_left on duplicate close
                        reject_new = True
                    else:
                        dup_to_close = self.connections[remote_id]
                        dup_to_close.peer_id = None
                        self.connections[remote_id] = conn
                else:
                    self.connections[remote_id] = conn

            if reject_new:
                conn.close()
                return
            if dup_to_close:
                dup_to_close.close()

            # Reply with handshake_ack if not yet acknowledged
            if not msg.get("is_ack"):
                conn.send({
                    "type": "handshake",
                    "is_ack": True,
                    "node_id": self.node_id,
                    "name": self.name,
                    "udp_port": self.udp_port,
                    "tcp_port": self.tcp_port,
                    "mode": self.mode,
                    "role": self.role,
                    "room": self.current_room,
                    "ready": self.ready,
                })

            self._log(f"Connected with '{conn.peer_name}' ({conn.addr[0]})")
            self._emit("peer_joined", remote_id, conn.peer_name)
            self._broadcast_lobby_roster()
            return

        sender_id = msg.get("sender_id", conn.peer_id)
        sender_name = msg.get("sender_name", conn.peer_name)
        target_id = msg.get("target_id")

        # If we are a Hub (Host or Dedicated Server), relay messages to other connected clients
        if self._is_relay_hub() and mtype in ("chat", "game_event", "room_change", "file_start", "file_chunk", "file_end"):
            if target_id and target_id != self.node_id:
                with self._conn_lock:
                    tconn = self.connections.get(target_id)
                if tconn:
                    tconn.send(msg)
                return
            elif not target_id:
                self._broadcast_tcp(msg, exclude_id=conn.peer_id)

        # If message is targeted specifically at someone else, ignore locally
        if target_id and target_id != self.node_id:
            return

        # 2. Room / Ready status change
        if mtype == "room_change":
            conn.room = msg.get("room", conn.room)
            conn.ready = msg.get("ready", conn.ready)
            self._broadcast_lobby_roster()

        # 3. Authoritative Roster Sync from Host/Server
        elif mtype == "roster_sync":
            roster = msg.get("roster", [])
            for item in roster:
                item["is_self"] = (item.get("peer_id") == self.node_id)
            self._emit("lobby_updated", roster)

        # 4. Chat Message
        elif mtype == "chat":
            room = msg.get("room", "*")
            if room in ("*", self.current_room):
                self._emit("chat", sender_id, sender_name, room, msg.get("text", ""))

        # 5. Custom Game Event / RPC
        elif mtype == "game_event":
            room = msg.get("room", "*")
            if room in ("*", self.current_room):
                self._emit("event", sender_id, msg.get("event_type", ""), msg.get("data", {}))

        # 6. File Transfer Reception
        elif mtype == "file_start":
            tid = msg["transfer_id"]
            self._incoming_files[tid] = {
                "filename": os.path.basename(msg["filename"]),
                "filesize": msg.get("filesize", 0),
                "total_chunks": msg.get("total_chunks", 1),
                "sha256": msg.get("sha256", ""),
                "sender_name": sender_name,
                "chunks": {},
            }
            self._emit("file_progress", msg["filename"], 0, msg.get("total_chunks", 1), sender_name)

        elif mtype == "file_chunk":
            tid = msg.get("transfer_id")
            finfo = self._incoming_files.get(tid)
            if finfo:
                idx = msg.get("chunk_index", 0)
                finfo["chunks"][idx] = base64.b64decode(msg.get("data", ""))
                received_count = len(finfo["chunks"])
                self._emit(
                    "file_progress",
                    finfo["filename"],
                    received_count,
                    finfo["total_chunks"],
                    finfo["sender_name"],
                )

        elif mtype == "file_end":
            tid = msg.get("transfer_id")
            finfo = self._incoming_files.pop(tid, None)
            if finfo:
                self._finalize_incoming_file(finfo)

    def _finalize_incoming_file(self, finfo: Dict[str, Any]) -> None:
        filename = finfo["filename"]
        save_path = os.path.join(self.download_dir, filename)
        # Avoid overwriting crucial system files if duplicate name exists
        base, ext = os.path.splitext(save_path)
        counter = 1
        while os.path.exists(save_path):
            save_path = f"{base}_{counter}{ext}"
            counter += 1

        sha256 = hashlib.sha256()
        with open(save_path, "wb") as f:
            for idx in range(finfo["total_chunks"]):
                chunk_bytes = finfo["chunks"].get(idx, b"")
                sha256.update(chunk_bytes)
                f.write(chunk_bytes)

        expected = finfo.get("sha256")
        actual = sha256.hexdigest()
        if expected and expected != actual:
            self._log(f"WARNING: Checksum mismatch for '{filename}'!")
        else:
            self._log(f"File received & verified: {save_path} (from {finfo['sender_name']})")
            self._emit("file_received", save_path, finfo["sender_name"])

    def _on_peer_disconnect(self, conn: _PeerConnection) -> None:
        with self._conn_lock:
            if conn in self._unregistered_conns:
                self._unregistered_conns.remove(conn)
            if conn.peer_id and self.connections.get(conn.peer_id) is conn:
                del self.connections[conn.peer_id]

        if conn.peer_id:
            with self._state_lock:
                self.world_state.pop(conn.peer_id, None)
            self._log(f"Peer disconnected: '{conn.peer_name}'")
            self._emit("peer_left", conn.peer_id, conn.peer_name)
            self._broadcast_lobby_roster()
