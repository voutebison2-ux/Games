"""
Account, Friends, Chats & Settings File Persistence (accounts.py)
=================================================================
Persists all user data cleanly under `data/`:
  - `data/accounts.json`       : Local user accounts (strictly unique usernames)
  - `data/known_players.json`  : All seen LAN players (name, icon, shade, stats)
  - `data/friends.json`        : Saved friends list per account
  - `data/chats.json`          : Global chat & private DM threads
  - `data/session.json`        : Active account + settings (theme, language, GitHub repo, auto-update)
  - `data/avatars/`            : Uploaded custom `.png`/`.gif` avatar files

Enforces strict duplicate-person prevention locally and across the LAN.
"""

import json
import os
import shutil
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

from version import DEFAULT_GITHUB_REPO


# Built-in vector avatar icons (strict monochrome artwork in catalog.py)
ICON_CATALOG: List[Dict[str, str]] = [
    {"id": "cat", "label": "Cat"},
    {"id": "crown", "label": "Crown"},
    {"id": "skull", "label": "Skull"},
    {"id": "spade", "label": "Spade"},
    {"id": "bolt", "label": "Bolt"},
    {"id": "bomb", "label": "Bomb"},
    {"id": "robot", "label": "Bot"},
    {"id": "ghost", "label": "Ghost"},
    {"id": "star", "label": "Star"},
    {"id": "fire", "label": "Flame"},
]

# Strict 3-color monochrome shades (White, Grays, Black ONLY)
AVATAR_COLORS: List[str] = [
    "#FFFFFF",
    "#D9D9D9",
    "#A6A6A6",
    "#737373",
    "#404040",
    "#181818",
]


def normalize_username(name: str) -> str:
    return " ".join(name.strip().split()).lower()


def validate_username(name: str) -> Tuple[bool, str]:
    cleaned = " ".join(name.strip().split())
    if len(cleaned) < 2:
        return False, "Username must be at least 2 characters."
    if len(cleaned) > 20:
        return False, "Username must be 20 characters or fewer."
    return True, cleaned


class AccountManager:
    """Manages accounts, friends, chat history, settings, and file persistence."""

    def __init__(self, base_dir: Optional[str] = None) -> None:
        self.base_dir = base_dir or os.path.dirname(os.path.abspath(__file__))
        self.data_dir = os.path.join(self.base_dir, "data")
        self.avatars_dir = os.path.join(self.data_dir, "avatars")
        os.makedirs(self.avatars_dir, exist_ok=True)

        self.accounts_file = os.path.join(self.data_dir, "accounts.json")
        self.players_file = os.path.join(self.data_dir, "known_players.json")
        self.friends_file = os.path.join(self.data_dir, "friends.json")
        self.chats_file = os.path.join(self.data_dir, "chats.json")
        self.session_file = os.path.join(self.data_dir, "session.json")

        self.accounts: Dict[str, Dict[str, Any]] = {}
        self.known_players: Dict[str, Dict[str, Any]] = {}
        self.friends: Dict[str, Dict[str, Dict[str, Any]]] = {}  # owner_key -> {friend_key -> info}
        self.chats: Dict[str, List[Dict[str, Any]]] = {"global": []}  # thread_key -> messages
        self.session: Dict[str, Any] = {}
        self.load()

    # -----------------------------------------------------------------------
    # JSON Read / Atomic Write
    # -----------------------------------------------------------------------
    def _read_json(self, path: str, default: Any) -> Any:
        if not os.path.isfile(path):
            return default
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return default

    def _write_json(self, path: str, payload: Any) -> None:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)
        os.replace(tmp, path)

    def load(self) -> None:
        raw_acc = self._read_json(self.accounts_file, {})
        self.accounts = raw_acc if isinstance(raw_acc, dict) else {}
        raw_pl = self._read_json(self.players_file, {})
        self.known_players = raw_pl if isinstance(raw_pl, dict) else {}
        raw_fr = self._read_json(self.friends_file, {})
        self.friends = raw_fr if isinstance(raw_fr, dict) else {}
        raw_ch = self._read_json(self.chats_file, {"global": []})
        self.chats = raw_ch if isinstance(raw_ch, dict) else {"global": []}
        if "global" not in self.chats:
            self.chats["global"] = []
        raw_sess = self._read_json(self.session_file, {})
        self.session = raw_sess if isinstance(raw_sess, dict) else {}

    def save_all(self) -> None:
        self._write_json(self.accounts_file, self.accounts)
        self._write_json(self.players_file, self.known_players)
        self._write_json(self.friends_file, self.friends)
        self._write_json(self.chats_file, self.chats)
        self._write_json(self.session_file, self.session)

    # -----------------------------------------------------------------------
    # Persistent Settings (Theme, Language, GitHub Repo, Auto-Update)
    # -----------------------------------------------------------------------
    def get_setting(self, key: str, default: Any = None) -> Any:
        defaults = {
            "theme": "dark",            # "dark" (Black) or "light" (White)
            "language": "en",           # "en", "fr", "es", "de"
            "github_repo": DEFAULT_GITHUB_REPO,
            "auto_update": True,
        }
        return self.session.get(key, defaults.get(key, default))

    def set_setting(self, key: str, value: Any) -> None:
        self.session[key] = value
        self._write_json(self.session_file, self.session)

    # -----------------------------------------------------------------------
    # Account CRUD (Enforces Strictly Unique Username)
    # -----------------------------------------------------------------------
    def list_accounts(self) -> List[Dict[str, Any]]:
        return sorted(self.accounts.values(), key=lambda a: a.get("last_seen", 0), reverse=True)

    def get_account(self, username: str) -> Optional[Dict[str, Any]]:
        return self.accounts.get(normalize_username(username))

    def get_last_account(self) -> Optional[Dict[str, Any]]:
        key = self.session.get("last_username_key")
        if key and key in self.accounts:
            return self.accounts[key]
        accs = self.list_accounts()
        return accs[0] if accs else None

    def set_last_account(self, username: str) -> None:
        key = normalize_username(username)
        if key in self.accounts:
            self.accounts[key]["last_seen"] = time.time()
            self.session["last_username_key"] = key
            self.save_all()

    def create_account(
        self,
        username: str,
        icon_id: str = "cat",
        avatar_color: str = "#D9D9D9",
        custom_icon_src: Optional[str] = None,
    ) -> Tuple[bool, Any]:
        ok, cleaned = validate_username(username)
        if not ok:
            return False, cleaned

        key = normalize_username(cleaned)
        if key in self.accounts:
            return False, f"Account '{cleaned}' already exists! There cannot be two of the same person."

        account_id = str(uuid.uuid4())[:12]
        custom_icon_rel = ""
        if custom_icon_src and os.path.isfile(custom_icon_src):
            ext = os.path.splitext(custom_icon_src)[1].lower()
            if ext in (".png", ".gif"):
                dest_name = f"{account_id}{ext}"
                dest_path = os.path.join(self.avatars_dir, dest_name)
                shutil.copy2(custom_icon_src, dest_path)
                custom_icon_rel = os.path.join("data", "avatars", dest_name)

        now = time.time()
        acc = {
            "account_id": account_id,
            "username": cleaned,
            "username_key": key,
            "icon_id": icon_id or "cat",
            "avatar_color": avatar_color if avatar_color in AVATAR_COLORS else "#D9D9D9",
            "custom_icon": custom_icon_rel,
            "wins": 0,
            "meows": 0,
            "games_played": 0,
            "poker_chips": 1000,
            "created_at": now,
            "last_seen": now,
        }
        self.accounts[key] = acc
        self.record_known_player(acc)
        self.session["last_username_key"] = key
        self.save_all()
        return True, acc

    def update_account(
        self,
        current_username: str,
        new_username: Optional[str] = None,
        icon_id: Optional[str] = None,
        avatar_color: Optional[str] = None,
        custom_icon_src: Optional[str] = None,
    ) -> Tuple[bool, Any]:
        old_key = normalize_username(current_username)
        acc = self.accounts.get(old_key)
        if not acc:
            return False, "Account not found."

        target_key = old_key
        if new_username is not None:
            ok, cleaned = validate_username(new_username)
            if not ok:
                return False, cleaned
            new_key = normalize_username(cleaned)
            if new_key != old_key and new_key in self.accounts:
                return False, f"Username '{cleaned}' is already taken!"
            acc["username"] = cleaned
            acc["username_key"] = new_key
            target_key = new_key

        if icon_id is not None:
            acc["icon_id"] = icon_id
        if avatar_color is not None:
            acc["avatar_color"] = avatar_color if avatar_color in AVATAR_COLORS else "#D9D9D9"
        if custom_icon_src is not None:
            if custom_icon_src == "":
                acc["custom_icon"] = ""
            elif os.path.isfile(custom_icon_src):
                ext = os.path.splitext(custom_icon_src)[1].lower()
                if ext in (".png", ".gif"):
                    dest_name = f"{acc['account_id']}{ext}"
                    dest_path = os.path.join(self.avatars_dir, dest_name)
                    shutil.copy2(custom_icon_src, dest_path)
                    acc["custom_icon"] = os.path.join("data", "avatars", dest_name)

        acc["last_seen"] = time.time()
        if target_key != old_key:
            del self.accounts[old_key]
            self.accounts[target_key] = acc
            if old_key in self.friends:
                self.friends[target_key] = self.friends.pop(old_key)
            if self.session.get("last_username_key") == old_key:
                self.session["last_username_key"] = target_key

        self.record_known_player(acc)
        self.save_all()
        return True, acc

    def record_stats(
        self,
        username: str,
        won: bool = False,
        meowed: bool = False,
        poker_chips: Optional[int] = None,
    ) -> None:
        key = normalize_username(username)
        now = time.time()
        for store in (self.accounts, self.known_players):
            if key in store:
                store[key]["games_played"] = store[key].get("games_played", 0) + 1
                if won:
                    store[key]["wins"] = store[key].get("wins", 0) + 1
                if meowed:
                    store[key]["meows"] = store[key].get("meows", 0) + 1
                if poker_chips is not None:
                    store[key]["poker_chips"] = int(poker_chips)
                store[key]["last_seen"] = now
        self.save_all()

    def record_known_player(self, profile: Dict[str, Any]) -> None:
        uname = profile.get("username") or profile.get("name") or ""
        if not uname:
            return
        key = normalize_username(uname)
        existing = self.known_players.get(key, {})
        existing.update({
            "account_id": profile.get("account_id", existing.get("account_id", "")),
            "username": uname,
            "username_key": key,
            "icon_id": profile.get("icon_id", existing.get("icon_id", "cat")),
            "avatar_color": profile.get("avatar_color", existing.get("avatar_color", "#A6A6A6")),
            "custom_icon": profile.get("custom_icon", existing.get("custom_icon", "")),
            "wins": max(existing.get("wins", 0), profile.get("wins", 0)),
            "meows": max(existing.get("meows", 0), profile.get("meows", 0)),
            "games_played": max(existing.get("games_played", 0), profile.get("games_played", 0)),
            "last_seen": time.time(),
        })
        self.known_players[key] = existing
        self._write_json(self.players_file, self.known_players)

    def get_custom_icon_abs_path(self, account: Dict[str, Any]) -> Optional[str]:
        rel = account.get("custom_icon") or ""
        if not rel:
            return None
        full = os.path.join(self.base_dir, rel)
        return full if os.path.isfile(full) else None

    # -----------------------------------------------------------------------
    # Friends Management (Persisted to `data/friends.json`)
    # -----------------------------------------------------------------------
    def get_friends(self, owner_username: str) -> List[Dict[str, Any]]:
        okey = normalize_username(owner_username)
        fmap = self.friends.get(okey, {})
        return sorted(fmap.values(), key=lambda f: f.get("username", "").lower())

    def is_friend(self, owner_username: str, target_username: str) -> bool:
        okey = normalize_username(owner_username)
        tkey = normalize_username(target_username)
        return tkey in self.friends.get(okey, {})

    def add_friend(self, owner_username: str, target_profile: Dict[str, Any]) -> bool:
        okey = normalize_username(owner_username)
        tname = target_profile.get("username") or target_profile.get("name") or ""
        tkey = normalize_username(tname)
        if not tkey or tkey == okey:
            return False
        if okey not in self.friends:
            self.friends[okey] = {}
        self.friends[okey][tkey] = {
            "username": tname,
            "username_key": tkey,
            "icon_id": target_profile.get("icon_id", "cat"),
            "avatar_color": target_profile.get("avatar_color", "#A6A6A6"),
            "added_at": self.friends[okey].get(tkey, {}).get("added_at", time.time()),
            "last_seen": time.time(),
        }
        self._write_json(self.friends_file, self.friends)
        return True

    def remove_friend(self, owner_username: str, target_username: str) -> bool:
        okey = normalize_username(owner_username)
        tkey = normalize_username(target_username)
        if okey in self.friends and tkey in self.friends[okey]:
            del self.friends[okey][tkey]
            self._write_json(self.friends_file, self.friends)
            return True
        return False

    # -----------------------------------------------------------------------
    # Global Chat & Private Direct Messages (Persisted to `data/chats.json`)
    # -----------------------------------------------------------------------
    @staticmethod
    def dm_thread_key(user_a: str, user_b: str) -> str:
        pair = sorted([normalize_username(user_a), normalize_username(user_b)])
        return f"dm:{pair[0]}|{pair[1]}"

    def append_chat(self, thread_key: str, sender: str, text: str, ts: Optional[float] = None) -> Dict[str, Any]:
        entry = {"sender": sender, "text": text, "ts": ts or time.time()}
        if thread_key not in self.chats:
            self.chats[thread_key] = []
        self.chats[thread_key].append(entry)
        self.chats[thread_key] = self.chats[thread_key][-120:]
        self._write_json(self.chats_file, self.chats)
        return entry

    def get_chat_messages(self, thread_key: str) -> List[Dict[str, Any]]:
        return list(self.chats.get(thread_key, []))


# ---------------------------------------------------------------------------
# LAN Duplicate-Person Guard
# ---------------------------------------------------------------------------
def find_duplicate_online_player(
    username: str,
    account_id: str,
    my_node_id: str,
    world_state: Dict[str, Dict[str, Any]],
    discovered_nodes: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Optional[Dict[str, Any]]:
    """
    Check if another live PC on the LAN is already using the same username
    (case-insensitive) or account_id.
    """
    target_key = normalize_username(username)
    now = time.time()

    for pid, pinfo in world_state.items():
        if pid == my_node_id:
            continue
        if now - pinfo.get("updated_at", 0) > 8.0:
            continue
        st = pinfo.get("state", {})
        if not st.get("party_player"):
            continue
        other_name = st.get("username") or pinfo.get("name") or ""
        other_key = normalize_username(other_name)
        other_aid = st.get("account_id", "")
        if (target_key and other_key == target_key) or (account_id and other_aid and other_aid == account_id):
            return {
                "peer_id": pid,
                "username": other_name,
                "account_id": other_aid,
                "joined_at": st.get("joined_at", 0.0),
            }

    if discovered_nodes:
        for nid, info in discovered_nodes.items():
            if nid == my_node_id:
                continue
            if now - info.get("last_seen", 0) > 8.0:
                continue
            other_name = info.get("name", "")
            if target_key and normalize_username(other_name) == target_key:
                return {
                    "peer_id": nid,
                    "username": other_name,
                    "account_id": "",
                    "joined_at": info.get("ts", 0.0),
                }

    return None
