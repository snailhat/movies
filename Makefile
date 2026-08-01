lint:
	uv run ruff check

local:
	uv run streamlit run Home.py

deploy:
	fly deploy