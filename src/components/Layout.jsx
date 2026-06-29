import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { useSidebar } from '../context/AppContext.jsx';

export default function Layout({ children }) {
  const { mini } = useSidebar();
  return (
    <div className="admin-layout">
      <Sidebar />
      <div className={`main-content ${mini ? 'mini' : ''}`}>
        <Topbar />
        <div className="page-body">{children}</div>
      </div>
    </div>
  );
}
