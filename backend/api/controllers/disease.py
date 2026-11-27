from typing import Optional
from fastapi import APIRouter, File, UploadFile, HTTPException, Query
from services.leaf_disease_service import LeafDiseaseService, DISEASE_KNOWLEDGE_BASE

router = APIRouter()

@router.get("/model-status")
def get_model_status():
    """Returns status and diagnostic details of the leaf disease deep learning model."""
    return LeafDiseaseService.get_model_status()


@router.post("/scan-leaf")
async def scan_leaf(
    file: UploadFile = File(...),
    crop: Optional[str] = Query(None, description="Optional crop context, e.g. Tomato, Rice, Potato")
):
    """
    Accepts an uploaded image of a crop leaf and returns data-driven pathology diagnostic results
    combining MobileNetV2 deep learning vision and multi-class optical feature ML models.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    
    result = LeafDiseaseService.analyze_leaf_image(contents, file.filename or "leaf.jpg", crop_context=crop)
    if not result.get("success"):
        raise HTTPException(status_code=500, detail=result.get("error", "Analysis failed"))
    
    return result

@router.get("/diseases")
def get_all_diseases(crop: Optional[str] = Query(None, description="Optional crop filter, e.g. Tomato, Rice")):
    """Returns directory of all recognizable leaf diseases and their organic remedies."""
    items = LeafDiseaseService.get_supported_diseases(crop=crop)
    return {
        "count": len(items),
        "filter_crop": crop,
        "diseases": items,
        "knowledge_base": DISEASE_KNOWLEDGE_BASE
    }
