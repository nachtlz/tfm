# src/models/dataset.py

import torch
from torch.utils.data import Dataset

class Dataset(Dataset):
    def __init__(self, df, event_map):
        """
        df debe contener columnas:
          - offensive_players: lista de 5 IDs
          - defensive_players: lista de 5 IDs
          - event_type: entero original
        event_map: dict que mapea event_type → índice 0–5
        """
        self.df = df.reset_index(drop=True)
        self.map = event_map

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        off = torch.tensor(row.offensive_players, dtype=torch.long)
        de  = torch.tensor(row.defensive_players, dtype=torch.long)
        y   = torch.tensor(self.map[row.play_type_final], dtype=torch.long)
        return off, de, y
