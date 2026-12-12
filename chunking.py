"""Split evidence text into overlapping chunks for storage and retrieval."""

# Preferred break points, strongest first: paragraph, line, sentence, word.
BREAKS = ('\n\n', '\n', '. ', '? ', '! ', '; ', ' ')


def split_text(text, size=500, overlap=50):
    """Return chunks of at most `size` characters; each chunk repeats up to `overlap`
    characters from the end of the one before, so a sentence cut at a boundary is still
    found whole in one of them. Breaks fall at the strongest boundary in the second half
    of the window, and mid-word only when a window has no space at all."""
    if not 0 <= overlap < size:
        raise ValueError('overlap must be at least 0 and smaller than size')
    text = text.strip()
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            window = text[start:end]
            for mark in BREAKS:
                cut = window.rfind(mark, size // 2)
                if cut != -1:
                    end = start + cut + len(mark)
                    break
        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
        # Begin the next chunk at a word start, not inside a word.
        space = text.find(' ', start, end)
        if space != -1 and start > 0 and not text[start - 1].isspace():
            start = space + 1
    return chunks
