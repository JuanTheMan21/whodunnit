
from langgraph.graph import StateGraph, START, END
from agents.nodes import (
    receive_card,
    calculate_stress_delta,
    decide_response_strategy,
    generate_response,
    stream_response,
)
from agents.state import SuspectState


graph = StateGraph(SuspectState)

graph.add_node("receive_card", receive_card)
graph.add_node("calculate_stress_delta", calculate_stress_delta)
graph.add_node("decide_response_strategy", decide_response_strategy)
graph.add_node("generate_response", generate_response)
graph.add_node("stream_response", stream_response)

graph.add_edge(START, "receive_card")
graph.add_edge("receive_card", "calculate_stress_delta")
graph.add_edge("calculate_stress_delta", "decide_response_strategy")
graph.add_edge("decide_response_strategy", "generate_response")
graph.add_edge("generate_response", "stream_response")
graph.add_edge("stream_response", END)

app = graph.compile()
