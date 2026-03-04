import torch
from torch import nn


class AddonAutoencoder(nn.Module):
    def __init__(self, input_dim, addon_dim, hidden_dim=64, z_dim=12):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, z_dim),
        )
        self.decoder = nn.Sequential(
            nn.Linear(z_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, addon_dim),
        )

    def forward(self, x):
        z = self.encoder(x)
        logits = self.decoder(z)
        return z, logits

    def encode(self, x):
        self.eval()
        with torch.no_grad():
            return self.encoder(x)

