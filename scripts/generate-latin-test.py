"""Generate a bounded set of Latin voice samples for evaluation, not lesson playback."""
from pathlib import Path
import subprocess
import tempfile
import wave
import numpy as np
import torch
from transformers import AutoTokenizer, VitsModel

words = ["specere", "perspicere", "respicere", "spectare", "exspectare", "suspicere", "prospicere"]
out = Path("dist/latin-test")
out.mkdir(parents=True, exist_ok=True)
if all((out / (w + ".mp3")).is_file() and (out / (w + ".mp3")).stat().st_size > 128 for w in words):
    print("All 7 Latin samples are cached.")
    raise SystemExit(0)
model_id = "facebook/mms-tts-lat"
torch.set_num_threads(2)
torch.manual_seed(42)
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = VitsModel.from_pretrained(model_id, use_safetensors=True).eval()
for word in words:
    inputs = tokenizer(word, return_tensors="pt")
    with torch.inference_mode():
        data = model(**inputs).waveform.cpu().numpy().reshape(-1)
    if not np.isfinite(data).all() or len(data) < 1000 or not np.any(data):
        raise RuntimeError("Invalid waveform: " + word)
    pcm = (np.clip(data, -1.0, 1.0) * 32767).astype("<i2")
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "sample.wav"
        with wave.open(str(wav), "wb") as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(model.config.sampling_rate)
            f.writeframes(pcm.tobytes())
        target = out / (word + ".mp3")
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-ac","1","-b:a","96k",str(target)],check=True)
        if target.stat().st_size < 128:
            raise RuntimeError("Invalid MP3: " + word)
    print("Created:", word, flush=True)
