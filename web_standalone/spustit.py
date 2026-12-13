from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
import webbrowser


ROOT = Path(__file__).resolve().parent
ADDRESS = "127.0.0.1"
PORT = 8000
URL = f"http://{ADDRESS}:{PORT}/"


class StaticFileHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)


def main():
    server = ThreadingHTTPServer((ADDRESS, PORT), StaticFileHandler)
    print(f"Statická Todo aplikácia beží na {URL}")
    print("Zastavenie: stlač Ctrl+C v tomto okne.")
    browser_timer = Timer(1, lambda: webbrowser.open(URL))
    browser_timer.daemon = True
    browser_timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer sa zastavuje.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
