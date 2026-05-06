from __future__ import annotations

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import time
from urllib.parse import unquote, urlparse


ROOT = Path(__file__).resolve().parent
HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", 8000))


rides = [
    {
        "id": 1,
        "driver": "Aarav",
        "vehicle": "Hyundai i20",
        "from": "Koramangala",
        "to": "Electronic City",
        "time": "08:30",
        "seats": 3,
        "price": 140,
        "direction": "Southbound",
        "rating": 4.9,
        "verified": True,
    },
    {
        "id": 2,
        "driver": "Meera",
        "vehicle": "Tata Nexon EV",
        "from": "Indiranagar",
        "to": "Whitefield",
        "time": "09:00",
        "seats": 2,
        "price": 110,
        "direction": "Eastbound",
        "rating": 4.8,
        "verified": True,
    },
    {
        "id": 3,
        "driver": "Kabir",
        "vehicle": "Honda Activa",
        "from": "HSR Layout",
        "to": "Marathahalli",
        "time": "08:45",
        "seats": 1,
        "price": 70,
        "direction": "Eastbound",
        "rating": 4.7,
        "verified": False,
    },
    {
        "id": 4,
        "driver": "Nisha",
        "vehicle": "Toyota Innova",
        "from": "Jayanagar",
        "to": "Kempegowda Airport",
        "time": "06:15",
        "seats": 4,
        "price": 320,
        "direction": "Airport route",
        "rating": 5.0,
        "verified": True,
    },
]

bookings = []


def next_id() -> int:
    return int(time() * 1000)


def public_state() -> dict:
    return {"rides": rides, "bookings": bookings}


class RoadShareHandler(BaseHTTPRequestHandler):
    server_version = "RoadSharePython/1.0"

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/state":
            self.send_json(public_state())
            return

        self.serve_static(path)

    def do_POST(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/rides":
            self.create_ride()
            return

        if path.startswith("/api/rides/") and path.endswith("/book"):
            ride_id = path[len("/api/rides/") : -len("/book")]
            self.book_ride(ride_id)
            return

        self.send_json({"message": "Route not found"}, status=404)

    def create_ride(self) -> None:
        data = self.read_json()
        required = ["driver", "vehicle", "from", "to", "time", "seats", "price", "direction"]

        if not all(str(data.get(field, "")).strip() for field in required):
            self.send_json({"message": "Please fill every ride detail."}, status=400)
            return

        try:
            seats = int(data["seats"])
            price = int(data["price"])
        except (TypeError, ValueError):
            self.send_json({"message": "Seats and price must be numbers."}, status=400)
            return

        if seats < 1 or seats > 6:
            self.send_json({"message": "Seats must be between 1 and 6."}, status=400)
            return

        if price < 20:
            self.send_json({"message": "Price per seat must be at least Rs. 20."}, status=400)
            return

        ride = {
            "id": next_id(),
            "driver": data["driver"].strip(),
            "vehicle": data["vehicle"].strip(),
            "from": data["from"].strip(),
            "to": data["to"].strip(),
            "time": data["time"].strip(),
            "seats": seats,
            "price": price,
            "direction": data["direction"].strip(),
            "rating": 4.6,
            "verified": False,
        }
        rides.insert(0, ride)
        self.send_json(ride, status=201)

    def book_ride(self, ride_id_text: str) -> None:
        try:
            ride_id = int(ride_id_text)
        except ValueError:
            self.send_json({"message": "Invalid ride id."}, status=400)
            return

        ride = next((item for item in rides if item["id"] == ride_id), None)
        if ride is None:
            self.send_json({"message": "Ride not found."}, status=404)
            return

        if ride["seats"] <= 0:
            self.send_json({"message": "This ride is fully booked."}, status=409)
            return

        ride["seats"] -= 1
        booking = {
            "id": next_id(),
            "ride_id": ride["id"],
            "driver": ride["driver"],
            "vehicle": ride["vehicle"],
            "from": ride["from"],
            "to": ride["to"],
            "time": ride["time"],
            "price": ride["price"],
        }
        bookings.insert(0, booking)
        self.send_json({"booking": booking, "ride": ride}, status=201)

    def serve_static(self, path: str) -> None:
        if path == "/":
            path = "/index.html"

        safe_path = unquote(path).lstrip("/")
        file_path = (ROOT / safe_path).resolve()

        try:
            file_path.relative_to(ROOT)
        except ValueError:
            self.send_json({"message": "File not found"}, status=404)
            return

        if not file_path.is_file():
            self.send_json({"message": "File not found"}, status=404)
            return

        content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        body = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return {}

        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except json.JSONDecodeError:
            return {}

    def send_json(self, data: dict, status: int = 200) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:
        print(f"{self.address_string()} - {format % args}")


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), RoadShareHandler)
    print(f"RoadShare is running at http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
