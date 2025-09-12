import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split

def prepare_nba2vec_data(df, test_size=0.2, validation_size=0.15, random_state=42):
    """
    Prepara los datos para NBA2Vec dividiendo en train, validation y test sets
    
    Parámetros:
    -----------
    df : pandas.DataFrame
        DataFrame con las columnas: offensive_players, defensive_players, event_type, etc.
    test_size : float
        Proporción para el conjunto de test (default: 0.2 = 20%)
    validation_size : float
        Proporción para el conjunto de validación (default: 0.15 = 15%)
    random_state : int
        Semilla para reproducibilidad (default: 42)
    
    Retorna:
    --------
    df_train, df_val, df_test, total_unique_ids
    """
    
    # Primero dividir en train+val y test
    df_temp, df_test = train_test_split(
        df, 
        test_size=test_size, 
        random_state=random_state, 
        shuffle=True
    )
    
    # Luego dividir el conjunto temporal en train y validation
    # Calculamos el tamaño relativo de validation respecto al conjunto temporal
    val_size_relative = validation_size / (1 - test_size)
    
    df_train, df_val = train_test_split(
        df_temp, 
        test_size=val_size_relative, 
        random_state=random_state, 
        shuffle=True
    )
    
    # Calcular total de jugadores únicos
    all_player_ids = set()
    
    # Extraer todos los IDs de jugadores ofensivos
    for row in df['offensive_players']:
        all_player_ids.update(row)
    
    # Extraer todos los IDs de jugadores defensivos
    for row in df['defensive_players']:
        all_player_ids.update(row)
    
    total_unique_ids = len(all_player_ids)
    
    # Resetear índices
    df_train = df_train.reset_index(drop=True)
    df_val = df_val.reset_index(drop=True)
    df_test = df_test.reset_index(drop=True)
    
    print(f"División completada:")
    print(f"  - Training set: {len(df_train)} jugadas ({len(df_train)/len(df)*100:.1f}%)")
    print(f"  - Validation set: {len(df_val)} jugadas ({len(df_val)/len(df)*100:.1f}%)")
    print(f"  - Test set: {len(df_test)} jugadas ({len(df_test)/len(df)*100:.1f}%)")
    print(f"  - Total jugadores únicos: {total_unique_ids}")
    
    return df_train, df_val, df_test, total_unique_ids

def create_player_id_mapping(df):
    """
    Crea un mapeo de player_ids a índices consecutivos para el modelo
    
    Parámetros:
    -----------
    df : pandas.DataFrame
        DataFrame completo con todas las jugadas
    
    Retorna:
    --------
    player_to_idx : dict
        Diccionario que mapea player_id → índice
    idx_to_player : dict  
        Diccionario que mapea índice → player_id
    """
    all_player_ids = set()
    
    # Recopilar todos los IDs únicos
    for row in df['offensive_players']:
        all_player_ids.update(row)
    for row in df['defensive_players']:
        all_player_ids.update(row)
    
    # Crear mapeo bidireccional
    sorted_players = sorted(list(all_player_ids))
    player_to_idx = {pid: idx for idx, pid in enumerate(sorted_players)}
    idx_to_player = {idx: pid for pid, idx in player_to_idx.items()}
    
    return player_to_idx, idx_to_player

# Función auxiliar para validar los datos
def validate_split_data(df_train, df_val, df_test):
    """
    Valida que la división de datos sea correcta
    """
    print("\n=== Validación de División de Datos ===")

    train_ids = set(df_train['play_id'])
    val_ids = set(df_val['play_id'])
    test_ids = set(df_test['play_id'])

    assert len(train_ids & val_ids) == 0, "Solapamiento entre train y validation"
    assert len(train_ids & test_ids) == 0, "Solapamiento entre train y test"
    assert len(val_ids & test_ids) == 0, "Solapamiento entre validation y test"

    print("✅ No hay solapamiento entre conjuntos")
    
    # Verificar distribución de event_types
    for name, df_subset in [("Train", df_train), ("Validation", df_val), ("Test", df_test)]:
        event_dist = df_subset['play_type_final'].value_counts().sort_index()
        print(f"\n{name} - Distribución de play_type_finals:")
        for event_type, count in event_dist.items():
            percentage = count / len(df_subset) * 100
            print(f"  Event {event_type}: {count} ({percentage:.1f}%)")

import ast

def parse_player_columns(df):
    """
    Convierte las columnas ofensiva y defensiva de strings a listas de enteros
    """
    df = df.copy()
    df['offensive_players'] = df['offensive_players'].apply(lambda x: ast.literal_eval(x) if isinstance(x, str) else x)
    df['defensive_players'] = df['defensive_players'].apply(lambda x: ast.literal_eval(x) if isinstance(x, str) else x)
    return df

# Uso del código
if __name__ == "__main__":
    # Supongamos que tu DataFrame se llama 'df'
    df = pd.read_csv("nba_plays_processed_2023-24.csv")  # O como hayas cargado tus datos

    df = df.drop_duplicates(subset='play_id', keep='first').reset_index(drop=True)

    df = parse_player_columns(df)
    
    # Dividir los datos
    df_train, df_val, df_test, total_unique_ids = prepare_nba2vec_data(
        df, 
        test_size=0.2,      # 20% para test
        validation_size=0.15, # 15% para validation  
        random_state=42     # Para reproducibilidad
    )
    
    # Crear mapeo de jugadores (útil para el modelo)
    player_to_idx, idx_to_player = create_player_id_mapping(df)
    
    # Validar la división
    validate_split_data(df_train, df_val, df_test)
    
    print(f"\n=== Resumen Final ===")
    print(f"Total de jugadas originales: {len(df)}")
    print(f"Total de jugadores únicos: {total_unique_ids}")
    print(f"DataFrames listos para NBA2Vec:")
    print(f"  - df_train: {len(df_train)} jugadas")
    print(f"  - df_val: {len(df_val)} jugadas") 
    print(f"  - df_test: {len(df_test)} jugadas")
