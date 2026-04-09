"""Text-to-speech using edge-tts (Microsoft neural voices, free)."""
import os
import io
import edge_tts

# Language → edge-tts voice mapping
LANGUAGE_VOICES: dict[str, str] = {
    "English": os.getenv("TTS_VOICE_EN", "en-US-JennyNeural"),
    "Hindi": os.getenv("TTS_VOICE_HI", "hi-IN-SwaraNeural"),
    "Tamil": os.getenv("TTS_VOICE_TA", "ta-IN-PallaviNeural"),
}

_DEFAULT_VOICE = LANGUAGE_VOICES["English"]


async def synthesize(text: str, language: str = "English") -> bytes:
    """Convert text to MP3 audio bytes in the specified language."""
    voice = LANGUAGE_VOICES.get(language, _DEFAULT_VOICE)
    communicate = edge_tts.Communicate(text, voice)
    audio_buffer = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_buffer.write(chunk["data"])
    return audio_buffer.getvalue()
