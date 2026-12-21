# Acadia Canine Academy: public static site

Fee-free public website for **acadiacanineacademy.com**.

Plain HTML + CSS (+ minimal JS for mobile nav, the mailto Contact Us form, and the Intake Form). No build step, no Node server, no Stripe, no auth, no client portal.

## Preview locally

From this folder:

```bash
cd ~/Desktop/aca/site
python3 -m http.server 8080
```

Then open: http://127.0.0.1:8080/

Any free port works (`python3 -m http.server 5500`, etc.). You can also open `index.html` directly in a browser; relative asset paths are used throughout.

## Pages

| File | Nav |
|------|-----|
| `index.html` | Home |
| `about.html` | About |
| `training.html` | Training |
| `puppy-foundation.html` | Training > Puppy Foundations |
| `functional-obedience.html` | Training > Functional Obedience |
| `basic-obedience.html` | Redirects to Functional Obedience |
| `advanced-obedience.html` | Training > Advanced Obedience |
| `behaviour-modification.html` | Training > Behaviour Modification |
| `board-and-train.html` | Training > Board and Train |
| `rehabilitation.html` | Training > Rehabilitation |
| `store.html` | Store |
| `contact.html` | Contact |
| `intake.html` | Intake Form |

Assets live in `assets/` (copied from `../airo-assets/`; originals untouched).

## Hosting

Point the domain (or GitHub Pages / Netlify / Cloudflare Pages / any static host) at **this folder** as the site root. Upload or push the contents of `site/`, not the parent `aca/` folder.

Recommended: set the document root so `index.html` is the homepage and paths like `/about.html` resolve.

## Notes for Ryan

- Public contact address is info@acadiacanineacademy.com (contact page and footer). The plain Contact Us form still opens a mailto to acadiacanineacademy@gmail.com via `js/main.js`. The Intake Form posts to the same Gmail inbox through FormSubmit.co, including optional dog photos. Do not list a personal Gmail, and do not send forms to ryan@acadiacanineacademy.com or info@.
- Social: Facebook, Instagram, YouTube, X. See `../SOCIAL_LINKS.md`.
- Puppy Foundations, Functional Obedience, Advanced Obedience and the Monday to Sunday Board and Train Bootcamp are available. Behaviour Modification is still marked Coming Soon. No session prices are posted. Contact us for pricing. Walk-in consultations welcome; in-home sessions anywhere in the Municipality of Clare (farther by request).
- Training, consultations and home visits use the Intake Form at `intake.html`. Old links such as `contact.html?program=home-visit` redirect there. Only owner name, email, dog name and main concern are required. Dog photos are optional (JPG or PNG, under 5 MB). The first FormSubmit delivery needs a one-time confirmation email sent to acadiacanineacademy@gmail.com.
- Four paperback books by Ryan R. McKenzie, with free preview PDFs. No Apex Protocol.
