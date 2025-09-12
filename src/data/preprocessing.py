import ast

def parse_player_columns(df):
    """
    Convierte las columnas ofensiva y defensiva de strings a listas de enteros
    """
    df = df.copy()
    df['offensive_players'] = df['offensive_players'].apply(lambda x: ast.literal_eval(x) if isinstance(x, str) else x)
    df['defensive_players'] = df['defensive_players'].apply(lambda x: ast.literal_eval(x) if isinstance(x, str) else x)
    return df