
from app.services.ingestion import load_file, chunk_documents
from pathlib import Path
from app.rag.vectorstore import add_documents

print("Starting document ingestion...")

# Load document
docs = load_file(Path("data/sample_kb/company_it_handbook.md"))
print(f"Documents loaded: {len(docs)}")

# Split document into chunks
chunks = chunk_documents(docs)
print(f"Chunks created: {len(chunks)}")

# Add chunks to Pinecone
result = add_documents(chunks)
print("Documents successfully added to Pinecone!")

print("Ingestion completed.")
