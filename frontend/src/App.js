// src/App.js
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { FilterProvider } from './contexts/FilterContext';
import Home from './pages/Home';
import Login from './pages/Login';
import IndividualBook from './pages/IndividualBook';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import Wishlist from './pages/Wishlist';
import SearchResults from './pages/SearchResults';
import AddBook from './pages/AddBook';
import MyBooks from './pages/MyBooks';
import ReadingStats from './pages/ReadingStats';
import Author from './pages/Author';
import Genre from './pages/Genre';
import Browse from './pages/Browse';
import ModeratorDash from './pages/ModeratorDash';
import Analytics from './components/Analytics';
import ModeratorBooks from './components/ModeratorBooks';
import UserManagement from './components/UserManagement';
import DemoBanner from './components/DemoBanner';

// Each route is wrapped in a layout-neutral element (display: contents) whose class
// scopes that page's stylesheet, so one page's CSS can't leak into another page.
const Page = ({ name, children }) => <div className={`page page-${name}`}>{children}</div>;

function App() {
  return (
    <Router>
      <FilterProvider>
        <Routes>
          <Route path="/" element={<Page name="home"><Home /></Page>} />
          <Route path="/search" element={<Page name="search"><SearchResults /></Page>} />
          <Route path="/login" element={<Page name="login"><Login /></Page>} />
          <Route path="/book/:id" element={<Page name="book"><IndividualBook /></Page>} />
          <Route path="/signup" element={<Page name="signup"><Signup /></Page>} />
          <Route path="/profile" element={<Page name="profile"><Profile /></Page>} />
          <Route path="/profile/:userId" element={<Page name="profile"><Profile /></Page>} />
          <Route path="/wishlist" element={<Page name="wishlist"><Wishlist /></Page>} />
          <Route path="/addbook" element={<Page name="addbook"><AddBook /></Page>} />
          <Route path="/my-books" element={<Page name="mybooks"><MyBooks /></Page>} />
          <Route path="/my-books/stats" element={<Page name="stats"><ReadingStats /></Page>} />
          <Route path="/author/:id" element={<Page name="author"><Author /></Page>} />
          <Route path="/genre/:id" element={<Page name="genre"><Genre /></Page>} />
          <Route path="/browse" element={<Page name="browse"><Browse /></Page>} />
          <Route path="/moderator-dashboard" element={<Page name="moderator"><ModeratorDash /></Page>} />
          <Route path="/moderator-books" element={<Page name="moderator-books"><ModeratorBooks /></Page>} />
          <Route path="/user-management" element={<Page name="user-management"><UserManagement /></Page>} />
          <Route path="/analytics" element={<Page name="analytics"><Analytics /></Page>} />
        </Routes>
        <DemoBanner />
      </FilterProvider>
    </Router>
  );
}

export default App;