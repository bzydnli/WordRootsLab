"""Render Turkish narration with the Azure Speech F0 resource using Ahmet Neural."""
import hashlib
import json
import os
import pathlib
import re
import time
import urllib.error
import urllib.request
from xml.sax.saxutils import escape

key = os.environ["AZURE_SPEECH_KEY"]
region = os.environ["AZURE_SPEECH_REGION"].strip().lower()
if not re.fullmatch(r"[a-z0-9]+", region):
    raise ValueError("Invalid Azure Speech region")
endpoint = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
root = pathlib.Path("dist")
out = root / "audio"
out.mkdir(parents=True, exist_ok=True)
entries = json.loads(pathlib.Path("audio-input.json").read_text(encoding="utf-8"))
manifest = {}
pending = []
for entry in entries:
    if entry["lang"] != "tr-TR":
        raise ValueError("Only Turkish narration is allowed")
    filename = hashlib.sha256(("azure-ahmet-v1|" + entry["key"]).encode()).hexdigest()[:24] + ".mp3"
    target = out / filename
    manifest[entry["key"]] = f"audio/{filename}"
    if not target.exists() or target.stat().st_size < 128:
        pending.append((entry, target))
# Safety cap for a single CI execution; use only a free F0 resource.
if sum(len(e["text"]) for e, _ in pending) > 50000:
    raise RuntimeError("Run would exceed the 50,000-character safety limit")
for i, (entry, target) in enumerate(pending, 1):
    ssml = '<speak version="1.0" xml:lang="tr-TR"><voice name="tr-TR-AhmetNeural">' + escape(entry["text"]) + '</voice></speak>'
    req = urllib.request.Request(endpoint, data=ssml.encode("utf-8"), headers={
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
        "User-Agent": "WordRootsLab",
    }, method="POST")
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                audio = resp.read()
                if len(audio) < 128:
                    raise RuntimeError("Empty audio response")
                target.write_bytes(audio)
            break
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise RuntimeError(f"Azure synthesis failed with HTTP {exc.code}") from None
            time.sleep(15 * (attempt + 1))
    print(f"Rendered {i}/{len(pending)}", flush=True)
    if i < len(pending):
        time.sleep(3.2)
for file in out.glob("*.mp3"):
    if f"audio/{file.name}" not in manifest.values():
        file.unlink()
(root / "audio-manifest.js").write_text("const preparedNarrator = 'Ahmet';\nconst preparedAudio = " + json.dumps(manifest, ensure_ascii=False) + ";\n", encoding="utf-8")
print(f"Ahmet Neural: {len(manifest)} samples validated, {len(pending)} generated.")
