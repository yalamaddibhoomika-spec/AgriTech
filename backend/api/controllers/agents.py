from fastapi import APIRouter, HTTPException
from models.schemas import AgentRunRequest, AgentRunResponse
from services.agent_crew import AgentCrewOrchestrator

router = APIRouter()

@router.post("/run", response_model=AgentRunResponse)
def run_agents(request: AgentRunRequest):
    """
    Executes the 10-agent CrewAI precision agriculture system.
    Returns agent collaboration trace logs and consolidated strategy recommendation.
    """
    try:
        inputs = request.model_dump()
        result = AgentCrewOrchestrator.run_crew(inputs)
        return AgentRunResponse(
            summary=result.get("summary", ""),
            logs=result.get("logs", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent execution failed: {str(e)}")

@router.get("/agents-info")
def get_agents_info():
    """
    Returns metadata list of all 10 specialized agricultural agents.
    """
    agents = []
    for name, meta in AgentCrewOrchestrator.AGENT_METADATA.items():
        agents.append({
            "name": name,
            "icon": meta.get("icon"),
            "role": meta.get("role")
        })
    return {"count": len(agents), "agents": agents}
