# 🔍 Duplicate Listing Finder – Listing Atlas

**A Smart Product Catalog Intelligence Platform for Duplicate Listing Detection**

Listing Atlas is a web-based catalog intelligence application designed to identify, organize, and analyze duplicate product listings across e-commerce catalogs. It groups similar product listings, displays matching information, and helps users explore product relationships through an interactive dashboard.

The application processes product listing data from CSV files and presents organized product groups with listing counts and matching confidence scores.

---

## 📌 Project Overview

In e-commerce marketplaces, the same product can appear multiple times under different product titles, descriptions, or listing details.

Managing these duplicate listings manually can be time-consuming and inefficient.

**Duplicate Listing Finder** addresses this problem by analyzing product catalog data, identifying similar listings, and organizing them into product groups.

The application provides a centralized dashboard to explore product groups, review matching results, and export grouped catalog data.

---

## ✨ Key Features

- **Duplicate Listing Detection:** Identifies potentially duplicate product listings.
- **Product Grouping:** Organizes related listings into inferred product groups.
- **Matching Confidence:** Displays confidence scores for product matches.
- **Interactive Dashboard:** Provides an organized interface for exploring catalog information.
- **Product Search:** Search for specific products within the catalog.
- **Category Filtering:** Filter products based on their categories.
- **Group Filtering:** Explore different product groups.
- **CSV Data Processing:** Reads product information from CSV datasets.
- **CSV Export:** Export product group information for further analysis.
- **Catalog Overview:** Displays listing statistics, distinct products, and duplicate groups.

---

## 🖥️ Application Dashboard

The dashboard provides an overview of the product catalog, including:

| Metric | Demo Dataset |
|---|---:|
| Total Listings Analyzed | 500 |
| Distinct Products | 180 |
| Duplicate Groups | 113 |

*These figures represent the demo dataset shown in the application and may change when the input data changes.*

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive interface |
| JavaScript | Frontend functionality and application logic |
| Node.js | Server-side JavaScript runtime |
| CSV | Product catalog data storage and processing |
| Git & GitHub | Version control and project hosting |
| Visual Studio Code | Development environment |

---

## 📂 Project Structure

```text
Duplicate-Listing-Finder/
│
├── client.js
├── index.html
├── styles.css
├── server.js
├── matcher.js
│
├── listings.csv
├── groups.csv
│
├── Duplicate Listing Finder.pdf
├── README.md
│
└── .gitignore
```

### File Descriptions

| File | Description |
|---|---|
| `client.js` | Handles client-side application functionality. |
| `index.html` | Main HTML page of the application. |
| `styles.css` | Contains application styling. |
| `server.js` | Handles server-side functionality. |
| `matcher.js` | Contains product matching logic. |
| `listings.csv` | Source product listing dataset. |
| `groups.csv` | Product grouping data. |
| `README.md` | Project documentation. |

---

## ⚙️ Installation and Setup

Follow these steps to run the project locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/)
- [Git](https://git-scm.com/)

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/Duplicate-Listing-Finder.git
```

### Step 2: Navigate to the Project Directory

```bash
cd Duplicate-Listing-Finder
```

### Step 3: Open the Project in VS Code

```bash
code .
```

### Step 4: Start the Application

Open the VS Code terminal and execute:

```bash
node server.js
```

### Step 5: Open in Browser

Open the local URL displayed in your terminal.

For example:

```text
http://127.0.0.1:4173
```

---

## 🔄 Application Workflow

1. **Data Input:** Product listing information is provided through CSV files.
2. **Data Processing:** The application reads and processes the product catalog.
3. **Product Matching:** The matching engine analyzes product listings to identify potential duplicates.
4. **Product Grouping:** Related listings are organized into product groups.
5. **Confidence Analysis:** Matching confidence information is displayed.
6. **Dashboard Visualization:** Users explore product groups, search listings, and apply filters.
7. **Data Export:** Users can export grouped product information as a CSV file.

---

## 🎯 Use Cases

- E-commerce product catalog management.
- Duplicate product identification.
- Marketplace listing organization.
- Product data quality improvement.
- Catalog intelligence and analysis.
- Reducing manual catalog management efforts.

---

## 🚀 Future Enhancements

- Integrate Machine Learning-based product similarity models.
- Implement NLP-based product title and description comparison.
- Add image-based product similarity detection.
- Improve matching accuracy using product attributes.
- Introduce advanced analytics and reporting.
- Support larger product catalogs and additional data formats.
- Add manual review and duplicate group management.

---

## 💡 Project Highlights

- Developed a web-based product catalog intelligence application.
- Implemented a product matching and grouping workflow.
- Worked with CSV-based product catalog data.
- Designed an interactive dashboard for exploring matching results.
- Integrated frontend and server-side JavaScript components.

---

## 👩‍💻 Author

**Dhruvi Modi**

Computer Engineering Student | AI/ML Enthusiast

- GitHub: [Your GitHub Profile](https://github.com/modidhruvi23)
- LinkedIn: [Your LinkedIn Profile](www.linkedin.com/in/dhruvi-modi-18a41a353)

---

⭐ If you find this project interesting, consider giving this repository a star!

**Duplicate Listing Finder – Making Product Catalogs Smarter and More Organized.**
