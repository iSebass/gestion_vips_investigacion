import urllib.request
import json

try:
    req = urllib.request.Request("http://localhost:8000/api/investigadores")
    with urllib.request.urlopen(req) as response:
        print("Success! 200 OK")
        print(len(json.loads(response.read().decode("utf-8"))), "investigators returned.")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}")
    print(e.read().decode("utf-8"))
except Exception as e:
    print(f"Error: {e}")
