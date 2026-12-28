"""Review syntax and semantic highlighting in Python."""
from dataclasses import dataclass

@dataclass
class Palette:
    name: str
    colors: list[str]

    def describe(self, index: int) -> str:
        return f"{index + 1}: {self.name} ({len(self.colors)} colors)"

DEFAULT_NAME = "NeuBrut"
palette = Palette(DEFAULT_NAME, ["#B84C61", "#006D77"])
print(palette.describe(0))
