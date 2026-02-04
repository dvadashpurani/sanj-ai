# AI Q&A Bot - Run Instructions

## Prerequisites
1.  **Node.js Installed**: Download from nodejs.org.
2.  **MongoDB Atlas**: A free cluster with a connection string.
3.  **Google Gemini API Key**: Free key from Google AI Studio.
4.  **Clerk Account**: Free account for authentication.

## Setup Steps

1.  **Environment Variables**
    - Open the file `.env.local` in this folder.
    - Fill in your keys:
      ```bash
      MONGODB_URI=...
      GOOGLE_API_KEY=...
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
      CLERK_SECRET_KEY=...
      ```

2.  **Install Dependencies**
    Open your terminal in this folder and run:
    ```bash
    npm install
    ```

3.  **Run the App**
    ```bash
    npm run dev
    ```
    - Open your browser to: [http://localhost:3000](http://localhost:3000)

## How to Upload Data (Admin)

1.  **Login**: Click the user icon in the top right to sign in.
2.  **Admin Check**: Ensure you have set your "role: admin" metadata in Clerk (as explained previously).
3.  **Upload**:
    - You will see an "Upload" area in the right sidebar (only visible to Admins).
    - Select your `.docx` file.
    - Click Upload.

## Files Provided
- `dummy_faq_simple.txt`: Use this to copy-paste into a Word doc for the "Side Panel" FAQs.
- `dummy_knowledge_rich.txt`: Use this for the "Main Chat" knowledge (supports images/charts).
