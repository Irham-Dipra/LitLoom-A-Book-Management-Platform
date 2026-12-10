// src/components/Navbar.jsx
import React, { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { FaUser, FaRegUserCircle } from 'react-icons/fa';
import { FiFilter, FiMenu, FiX } from 'react-icons/fi';
import './Navbar.css';
import SearchBar from './SearchBar';
import FilterBar from './FilterBar';
import { useFilter } from '../contexts/FilterContext';

function Navbar({ loggedIn, onSearch, showFilters = true, showRealTimeSearch = false, onRealTimeSearch }) {
  const navigate = useNavigate();
  const { filters, setFilters, isFilterOpen, setIsFilterOpen, hasActiveFilters, toggleFilter } = useFilter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleIconClick = () => {
    navigate(loggedIn ? '/profile' : '/login');
  };

  const defaultSearchHandler = (searchTerm) => {
    navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
  };

  return (
    <>
      <header className={`navbar ${menuOpen ? 'menu-open' : ''}`}>
        <div className="navbar-row">
          <button className="navbar-logo" onClick={() => navigate('/')} aria-label="LitLoom home">
            LitLoom<span className="navbar-logo-dot">.</span>
          </button>

          <nav className="navbar-center" onClick={() => setMenuOpen(false)}>
            <NavLink to="/my-books" end className={({ isActive }) => isActive ? 'active' : ''}>My Books</NavLink>
            <NavLink to="/my-books/stats" className={({ isActive }) => isActive ? 'active' : ''}>Stats</NavLink>
            <NavLink to="/browse" className={({ isActive }) => isActive ? 'active' : ''}>Community</NavLink>
          </nav>

          <div className="navbar-search">
            <SearchBar
              onSearch={showRealTimeSearch ? onRealTimeSearch : (onSearch || defaultSearchHandler)}
              showRealTimeResults={showRealTimeSearch}
              placeholder="Search books, authors, characters"
            />
          </div>

          <div className="navbar-right">
            {showFilters && (
              <button
                className={`navbar-icon-btn navbar-filter-btn ${hasActiveFilters() ? 'active' : ''}`}
                onClick={toggleFilter}
                aria-label="Filters"
                title="Filters"
              >
                <FiFilter />
                {hasActiveFilters() && <span className="filter-active-indicator" />}
              </button>
            )}
            <button className="navbar-icon-btn navbar-profile-btn" onClick={handleIconClick}
              aria-label={loggedIn ? 'Your profile' : 'Sign in'} title={loggedIn ? 'Your profile' : 'Sign in'}>
              {loggedIn ? <FaUser /> : <FaRegUserCircle />}
            </button>
            <button className="navbar-icon-btn navbar-menu-btn" onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Menu" aria-expanded={menuOpen}>
              {menuOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
      </header>

      {/* Filter dropdown - positioned below the navbar */}
      {showFilters && (
        <div className="navbar-filter-container">
          <FilterBar
            filters={filters}
            setFilters={setFilters}
            isOpen={isFilterOpen}
            setIsOpen={setIsFilterOpen}
          />
        </div>
      )}
    </>
  );
}

export default Navbar;
