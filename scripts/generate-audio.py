import hashlib
import json
import pathlib
import subprocess
import tempfile
import wave

from piper import PiperVoice
from trnorm import normalize

ROOT = pathlib.Path("dist")
OUT = ROOT / "audio"
OUT.mkdir(parents=True, exist_ok=True)
entries = json.loads(pathlib.Path("audio-input.json").read_text(encoding="utf-8"))
voice = PiperVoice.load(".voice/tr_TR-antalia-medium.onnx")
manifest = {}
for entry in entries:
    key, lang, text = entry["key"], entry["lang"], entry["text"]
    filename = hashlib.sha256(("antalia-v1|" + key).encode()).hexdigest()[:24] + ".mp3"
    target = OUT / filename
    if not target.exists() or target.stat().st_size < 128:
        with tempfile.TemporaryDirectory() as temp:
            wav = pathlib.Path(temp) / "speech.wav"
            if lang == "tr-TR":
                spoken = normalize(text).strip()
                if not spoken:
                    spoken = text
                with wave.open(str(wav), "wb") as handle:
                    voice.synthesize_wav(spoken, handle)
            else:
                raise ValueError(f"Unexpected audio language: {lang}")
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav),
                            "-ac", "1", "-b:a", "64k", str(target)], check=True)
    manifest[key] = f"audio/{filename}"
    if target.stat().st_size < 128:
        raise ValueError(f"Invalid audio: {key}")
for file in OUT.glob('*.mp3'):
    if f'audio/{file.name}' not in manifest.values():
        file.unlink()
(ROOT / "audio-manifest.js").write_text("const preparedNarrator = 'Antalya';\nconst preparedAudio = " + json.dumps(manifest, ensure_ascii=False) + ";\n", encoding="utf-8")
print(f"Generated/validated {len(manifest)} prepared audio segments.")
