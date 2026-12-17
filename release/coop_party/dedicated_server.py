"""
Dedicated Central Server & CLI Controller (dedicated_server.py)
===============================================================
Run this script on any PC that you want to act as a Dedicated Central Server
(Topology Option 2: MODE_DEDICATED).

Usage:
    python dedicated_server.py
    python dedicated_server.py --name "MainLabServer" --port 54546
"""

import argparse
import os
import sys
import time
from lan_net import LANNode, MODE_DEDICATED, DEFAULT_TCP_PORT, DEFAULT_DISCOVERY_PORT


def main() -> None:
    parser = argparse.ArgumentParser(description="LAN Co-Op Dedicated Central Server")
    parser.add_argument("--name", default="Central-LAN-Server", help="Server display name")
    parser.add_argument("--port", type=int, default=DEFAULT_TCP_PORT, help="TCP port for server")
    parser.add_argument("--discovery-port", type=int, default=DEFAULT_DISCOVERY_PORT, help="UDP discovery port")
    args = parser.parse_args()

    node = LANNode(
        name=args.name,
        mode=MODE_DEDICATED,
        role="server",
        tcp_port=args.port,
        discovery_port=args.discovery_port,
    )

    node.on("log", lambda msg: print(msg))
    node.on("peer_joined", lambda pid, pname: print(f"[+] PC Connected: {pname} ({pid})"))
    node.on("peer_left", lambda pid, pname: print(f"[-] PC Disconnected: {pname} ({pid})"))
    node.on("chat", lambda sid, sname, room, txt: print(f"[CHAT:{room}] {sname}: {txt}"))
    node.on("event", lambda sid, etype, data: print(f"[EVENT] From {sid} -> {etype}: {data}"))
    node.on("file_received", lambda path, sname: print(f"[FILE] Saved '{path}' from {sname}"))

    node.start()
    node.start_dedicated_server(args.name)

    print("\n" + "=" * 65)
    print(f" DEDICATED LAN SERVER RUNNING: {node.name}")
    print(f" IP Address : {node.local_ip}")
    print(f" TCP Port   : {node.tcp_port}  |  UDP Port: {node.udp_port}")
    print("=" * 65)
    print("Commands:")
    print("  list              - Show connected PCs & discovered LAN nodes")
    print("  say <message>     - Broadcast chat message to all PCs")
    print("  sendfile <path>   - Push a file/script to all connected PCs")
    print("  state             - Inspect synchronized world state")
    print("  quit              - Stop server\n")

    try:
        while True:
            cmd_line = input("server> ").strip()
            if not cmd_line:
                continue
            parts = cmd_line.split(" ", 1)
            cmd = parts[0].lower()
            arg = parts[1].strip() if len(parts) > 1 else ""

            if cmd in ("quit", "exit"):
                break
            elif cmd == "list":
                print("\n--- Connected Roster ---")
                for r in node.get_roster():
                    tag = "(SERVER)" if r["is_self"] else ""
                    print(f"  * {r['name']} [{r['peer_id']}] Room={r['room']} Ready={r['ready']} {tag}")
                print("\n--- Discovered LAN Beacons ---")
                for d in node.get_discovered_lobbies():
                    print(f"  * {d['name']} ({d['ip']}:{d['tcp_port']}) Mode={d['mode']}/{d['role']}")
                print()
            elif cmd == "say" and arg:
                node.send_chat(arg)
            elif cmd == "sendfile" and arg:
                if os.path.isfile(arg):
                    node.send_file(arg)
                else:
                    print(f"File not found: {arg}")
            elif cmd == "state":
                print(node.get_world_state())
            else:
                print("Unknown command. Use: list, say <msg>, sendfile <path>, state, quit")
    except (KeyboardInterrupt, EOFError):
        pass
    finally:
        node.stop()


if __name__ == "__main__":
    main()
