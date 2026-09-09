import { createBrowserRouter } from "react-router-dom";
import { HomePage } from "../pages/HomePage";
import { UploadPage } from "../pages/UploadPage";
import { DownloadEntryPage } from "../pages/DownloadEntryPage";
import { DownloadDetailPage } from "../pages/DownloadDetailPage";
import { TextPage } from "../pages/TextPage";
import { TextViewPage } from "../pages/TextViewPage";
import { AdminPage } from "../pages/AdminPage";

export const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/upload", element: <UploadPage /> },
  { path: "/download", element: <DownloadEntryPage /> },
  { path: "/download/:id", element: <DownloadDetailPage /> },
  { path: "/text", element: <TextPage /> },
  { path: "/text/:id", element: <TextViewPage /> },
  { path: "/admin", element: <AdminPage /> }
]);
