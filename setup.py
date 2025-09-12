from setuptools import setup, find_packages

setup(
    name="nba2vec",
    version="1.0.0",
    packages=find_packages(),
    install_requires=[
        "numpy>=1.24.3",
        "pandas>=2.0.3",
        "torch>=2.0.1",
        "scikit-learn>=1.3.0",
        "nba_api>=1.2.1",
        "matplotlib>=3.7.1",
        "seaborn>=0.12.2",
        "jupyter>=1.0.0"
    ],
    author="Tu Nombre",
    description="NBA2Vec: Dense Feature Representations of NBA Players",
    python_requires=">=3.8",
)
