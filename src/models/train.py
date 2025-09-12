import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from src.data.preprocessing import parse_player_columns
from src.data.split import prepare_nba2vec_data, validate_split_data
from src.data.mapping import create_player_id_mapping
from src.models.model import Model
from src.models.dataset import Dataset
from src.models.trainer import train
import pandas as pd

if __name__ == '__main__':
    # 1. Cargar y limpiar
    df = pd.read_csv("data/processed/nba_plays_impacting_events.csv")
    df = df.drop_duplicates(subset='play_id', keep='first').reset_index(drop=True)
    df = parse_player_columns(df)

    # 2. Crear mapeo y mapear IDs en df
    player_to_idx, idx_to_player = create_player_id_mapping(df)
    df['offensive_players'] = df['offensive_players'].apply(lambda lst: [player_to_idx[p] for p in lst])
    df['defensive_players'] = df['defensive_players'].apply(lambda lst: [player_to_idx[p] for p in lst])

    print(df['play_type_final'].value_counts(normalize=True))

    # 3. División
    df_train, df_val, df_test, total_unique_ids = prepare_nba2vec_data(df)
    validate_split_data(df_train, df_val, df_test)

    # 4. Mapping y datasets
    event_map = {
        'Rebound': 0,
        'Turnover': 1,
        'Foul': 2,
        'Violation': 3,
        '3PT shot made': 4,
        '3PT shot missed': 5,
        'Mid-range jump shot made': 6,
        'Mid-range jump shot missed': 7,
        'Close-range shot made': 8,
        'Close-range shot missed': 9,
        '1/1 FT made': 10,
        '0/1 FT made': 11,
        '1/2 FT made': 12,
        '0/2 FT made': 13,
        '2/2 FT made': 14,
        '1/3 FT made': 15,
        '2/3 FT made': 16,
        '3/3 FT made': 17,
        '0/3 FT made': 18
    }
    train_ds = Dataset(df_train, event_map)
    val_ds = Dataset(df_val, event_map)

    # 5. Entrenamiento
    model = Model(num_players=total_unique_ids)

    train(model, train_ds, val_ds, df=df, event_map=event_map)
