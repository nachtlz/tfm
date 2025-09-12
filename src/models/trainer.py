import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from tqdm import tqdm
from collections import Counter
from sklearn.utils.class_weight import compute_class_weight
import numpy as np

def train(model, train_ds, val_ds, lr=1e-3, batch_size=256, epochs=50, device=None, df=None, event_map=None):
    # Si no especificas dispositivo, elige cuda si está disponible, sino cpu
    if device is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(device)

    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=0)
    val_loader   = DataLoader(val_ds, batch_size=batch_size, shuffle=False, num_workers=0)

    optimizer = torch.optim.Adam(model.parameters(), lr=lr)

    # Asegúrate de que las clases están en el orden correcto (0..18) según event_map
    classes = np.array(list(event_map.values()))

    # Mapea etiquetas a índices para calcular pesos
    y_indices = df['play_type_final'].map(event_map).dropna().astype(int)

    class_weights = compute_class_weight(
        class_weight='balanced',
        classes=classes,
        y=y_indices
    )

    weights_tensor = torch.tensor(class_weights, dtype=torch.float32).to(device)

    criterion = nn.CrossEntropyLoss(weight=weights_tensor)

    model.to(device)
    for ep in range(1, epochs+1):
        model.train()
        total_loss = 0
        for off, de, y in tqdm(train_loader, desc=f"Epoch {ep}/{epochs}"):
            off, de, y = off.to(device), de.to(device), y.to(device)
            optimizer.zero_grad()
            pred = model(off, de)
            loss = criterion(pred, y)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()
        avg_train = total_loss / len(train_loader)

        # Validación
        model.eval()
        val_loss, correct, total = 0, 0, 0
        with torch.no_grad():
            for off, de, y in val_loader:
                off, de, y = off.to(device), de.to(device), y.to(device)
                pred = model(off, de)
                val_loss += criterion(pred, y).item()
                pred_cls = pred.argmax(dim=1)
                correct += (pred_cls == y).sum().item()
                total += y.size(0)
        avg_val = val_loss / len(val_loader)
        acc_val = correct / total

        all_preds = []
        with torch.no_grad():
            for off, de, y in val_loader:
                off, de = off.to(device), de.to(device)
                pred = model(off, de)
                pred_cls = pred.argmax(dim=1)
                all_preds.extend(pred_cls.cpu().tolist())

        print("Distribución de predicciones:", Counter(all_preds))

        print(f"Epoch {ep}: Train Loss {avg_train:.4f} | Val Loss {avg_val:.4f} | Val Acc {acc_val:.4f}")