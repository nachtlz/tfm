# src/models/nba2vec_model.py

import torch
import torch.nn as nn
import torch.nn.functional as F

class Model(nn.Module):
    def __init__(self, num_players, embedding_dim=8, hidden_dim=32, num_outcomes=19, dropout=0.2):
        super(Model, self).__init__()
        # Embeddings de jugadores
        self.player_embedding = nn.Embedding(num_players, embedding_dim)
        # Capa oculta
        self.hidden = nn.Linear(embedding_dim * 2, hidden_dim)
        self.dropout = nn.Dropout(dropout)
        # Capa de salida
        self.output = nn.Linear(hidden_dim, num_outcomes)

    def forward(self, off_ids, def_ids):
        # off_ids, def_ids: [batch_size, 5]
        off_emb = self.player_embedding(off_ids)       # [B,5,dim]
        def_emb = self.player_embedding(def_ids)       # [B,5,dim]
        # Promedio por equipo
        off_mean = off_emb.mean(dim=1)                # [B,dim]
        def_mean = def_emb.mean(dim=1)                # [B,dim]
        # Concatenar
        x = torch.cat([off_mean, def_mean], dim=1)    # [B,2*dim]
        # Propagación
        x = F.relu(self.hidden(x))
        x = self.dropout(x)
        logits = self.output(x)                       # [B,num_outcomes]
        return logits