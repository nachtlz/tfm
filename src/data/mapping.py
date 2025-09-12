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