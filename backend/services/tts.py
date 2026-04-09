"""Text-to-speech using edge-tts (Microsoft neural voices, free)."""
import os
import io
import edge_tts

TTS_VOICE = os.getenv("TTS_VOICE", "en-US-JennyNeural")


async def synthesize(text: str) -> bytes:
    """Convert text to MP3 audio bytes."""
    communicate = edge_tts.Communicate(text, TTS_VOICE)
    audio_buffer = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_buffer.write(chunk["data"])
    return audio_buffer.getvalue()
