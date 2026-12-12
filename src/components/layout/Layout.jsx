
import Header from './Header';
import Footer from './Footer';
import Ticker from './Ticker';
import ScrollToTop from '../common/ScrollToTop';

export default function Layout({ tickerItems = [], children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollToTop />
      <Ticker items={tickerItems} />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer items={tickerItems} />
    </div>
  );
}
