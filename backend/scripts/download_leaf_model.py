"""
Download pre-trained MobileNetV2 plant disease model from HuggingFace.
Run this script once: python scripts/download_leaf_model.py
"""
import os
import json
import sys

try:
    from huggingface_hub import hf_hub_download
    HF_HUB = True
except ImportError:
    HF_HUB = False
    import urllib.request

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
MODEL_PATH = os.path.join(MODELS_DIR, 'leaf_disease_mobilenet.pth')
CLASSES_PATH = os.path.join(MODELS_DIR, 'leaf_disease_classes.json')

PLANT_VILLAGE_CLASSES = [
    'Apple___Apple_scab','Apple___Black_rot','Apple___Cedar_apple_rust','Apple___healthy',
    'Blueberry___healthy','Cherry_(including_sour)___Powdery_mildew','Cherry_(including_sour)___healthy',
    'Corn_(maize)___Cercospora_leaf_spot_Gray_leaf_spot','Corn_(maize)___Common_rust_',
    'Corn_(maize)___Northern_Leaf_Blight','Corn_(maize)___healthy',
    'Grape___Black_rot','Grape___Esca_(Black_Measles)','Grape___Leaf_blight_(Isariopsis_Leaf_Spot)','Grape___healthy',
    'Orange___Haunglongbing_(Citrus_greening)','Peach___Bacterial_spot','Peach___healthy',
    'Pepper,_bell___Bacterial_spot','Pepper,_bell___healthy',
    'Potato___Early_blight','Potato___Late_blight','Potato___healthy',
    'Raspberry___healthy','Soybean___healthy','Squash___Powdery_mildew',
    'Strawberry___Leaf_scorch','Strawberry___healthy',
    'Tomato___Bacterial_spot','Tomato___Early_blight','Tomato___Late_blight','Tomato___Leaf_Mold',
    'Tomato___Septoria_leaf_spot','Tomato___Spider_mites_Two-spotted_spider_mite',
    'Tomato___Target_Spot','Tomato___Tomato_Yellow_Leaf_Curl_Virus','Tomato___Tomato_mosaic_virus','Tomato___healthy',
]

HF_REPO = 'Daksh159/plant-disease-mobilenetv2'
HF_FILENAME = 'mobilenetv2_plant.pth'

def download_with_urllib():
    url = f'https://huggingface.co/{HF_REPO}/resolve/main/{HF_FILENAME}'
    print(f'[INFO] Downloading from {url} ...')
    def progress(block_num, block_size, total_size):
        downloaded = block_num * block_size
        if total_size > 0:
            pct = min(downloaded / total_size * 100, 100)
            sys.stdout.write(f'\r  {pct:.1f}%  ({downloaded // 1024 // 1024} MB / {total_size // 1024 // 1024} MB)')
            sys.stdout.flush()
    urllib.request.urlretrieve(url, MODEL_PATH, reporthook=progress)
    print(f'\n[OK] Model saved to {MODEL_PATH}')

def main():
    os.makedirs(MODELS_DIR, exist_ok=True)
    if os.path.exists(MODEL_PATH):
        size_mb = os.path.getsize(MODEL_PATH) / 1024 / 1024
        print(f'[SKIP] Model already exists ({size_mb:.1f} MB)')
    else:
        if HF_HUB:
            try:
                from huggingface_hub import hf_hub_download
                import shutil
                cached = hf_hub_download(repo_id=HF_REPO, filename=HF_FILENAME)
                shutil.copy(cached, MODEL_PATH)
                print(f'[OK] Model downloaded via huggingface_hub -> {MODEL_PATH}')
            except Exception as e:
                print(f'[WARN] hf_hub failed ({e}), trying urllib...')
                download_with_urllib()
        else:
            download_with_urllib()

    if not os.path.exists(CLASSES_PATH):
        with open(CLASSES_PATH, 'w') as f:
            json.dump(PLANT_VILLAGE_CLASSES, f, indent=2)
        print(f'[OK] Class names saved -> {CLASSES_PATH}')
    else:
        print(f'[SKIP] Class names already exist.')

    print('\nSetup complete! Restart the backend to load the model.')

if __name__ == '__main__':
    main()
