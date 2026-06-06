from dotenv import load_dotenv
from langchain_groq import ChatGroq
import httpx
import os

load_dotenv()
print("Key found:", os.getenv("GROQ_API_KEY") is not None)
http_client = httpx.Client(
    verify=False
)

llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    api_key=os.getenv("GROQ_API_KEY"),
    http_client=http_client
)

response = llm.invoke("You are a murder suspect. Tell me your alibi.")
print(response.content)