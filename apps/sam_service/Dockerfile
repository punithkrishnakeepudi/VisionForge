FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for OpenCV
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    wget \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Download the model weights if they don't exist
RUN python -c "import os; import urllib.request; \
    if not os.path.exists('mobile_sam.pt'): \
    print('Downloading MobileSAM weights...'); \
    urllib.request.urlretrieve('https://github.com/ChaoningZhang/MobileSAM/raw/master/weights/mobile_sam.pt', 'mobile_sam.pt')"

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
