import { useEffect, useState } from 'react';
import { AppProvider } from './AppContext.jsx';
import FloatingChatBot from './components/FloatingChatBot.jsx';
import Footer from './components/Footer.jsx';
import Nav from './components/Nav.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { parseHash } from './lib.js';
import Admin from './pages/Admin.jsx';
import Home from './pages/Home.jsx';
import Pesan from './pages/Pesan.jsx';
import TrackOrder from './pages/TrackOrder.jsx';

// Routing sederhana lewat hash: / (beranda), /#pesan, /#lacak/<token>, /#admin
function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onChange = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export default function App() {
  const { page, param } = useRoute();
  return (
    <ToastProvider>
      <AppProvider>
        {page === 'admin' ? <Admin /> : (
          <div className="min-h-screen flex flex-col">
            <Nav currentPage={page} />
            <main key={page} className="anim-halaman flex-1">
              {page === 'pesan' ? <Pesan />
                : page === 'lacak' ? <TrackOrder tokenParam={param} />
                  : <><Home /><Footer /></>}
            </main>
            <FloatingChatBot currentPage={page} />
          </div>
        )}
      </AppProvider>
    </ToastProvider>
  );
}
