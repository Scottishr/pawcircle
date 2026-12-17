# YouTube upload kit (PetFinder.my - AI Fur Good)

Use the file **`pawcircle_pitch.mp4`** (0:00, 1080p, narrated). Upload as **Public** or **Unlisted** (Public is recommended; the Kaggle rules only need a YouTube link in the Media Gallery).

## Title

PawCircle: zero-cost on-device fundraising for PetFinder.my (simulated demo)

## Description (copy-paste)

PawCircle is a working digital-fundraising system for Malaysian animal rescuers, built for the Kaggle PetFinder.my - AI Fur Good research hackathon.

Three small models run entirely in the browser (no server, no paid API): a LightGBM long-stay urgency model trained on 14,993 shelter profiles, an EfficientNet-B0 PawScore photo model exported to ONNX, and a 22-feature behavioural bot filter that protects sponsor budgets. Donors fund care in Stripe test mode; fictional sponsors match RM 0.50 per verified share; rescuers get a PawScore and a 12-flag photo coach.

IMPORTANT: this is a simulated demo. All pets, shelters, sponsors, stories and payments are fictional or in Stripe test mode. No live PetFinder.my pages were scraped, and no competition photos are redistributed. Monthly hosting and inference cost: $0 per 1,000 active users (static site, on-device models).

Live demo: https://scottishr.github.io/pawcircle/
Code (MIT): https://github.com/Scottishr/pawcircle
Kaggle notebook: https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine

Chapters
0:00 The problem
0:08 Meet PawCircle
0:17 How it works
0:21 The home page
0:28 Zero cost
0:34 On-device AI
0:55 Pet detail and photo coach
1:03 Donations and sponsor match
1:09 Bot filter and live bot raid
1:23 Unit economics
1:40 Open source

Built by Scarttish.

## Tags (optional)

petfinder, animal welfare, fundraising, on-device ML, LightGBM, EfficientNet, ONNX, WebAssembly, bot filter, kaggle, Malaysia shelters, adoption

## After upload

Copy the video URL and replace `https://youtu.be/0hdQ_04FuBs` in `WRITEUP.md` (also update the duration if it differs). Then attach the URL in the Kaggle Writeup's Media Gallery.
