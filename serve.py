"""
Serve Math Contest Coach so an iPad on the same Wi-Fi can open it.

Run:   python serve.py
Then type the address it prints into Safari on the iPad.
Press Ctrl+C to stop.
"""
import http.server
import os
import socket

PORT = 8000


def local_ip():
    # Finds this computer's address on the home network (no data is sent).
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


os.chdir(os.path.dirname(os.path.abspath(__file__)))
handler = http.server.SimpleHTTPRequestHandler
with http.server.ThreadingHTTPServer(("0.0.0.0", PORT), handler) as server:
    print("Math Contest Coach is running!")
    print(f"  On this computer:  http://localhost:{PORT}")
    print(f"  On the iPad:       http://{local_ip()}:{PORT}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
