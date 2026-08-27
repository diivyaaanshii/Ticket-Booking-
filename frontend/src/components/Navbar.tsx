import React, { useState, useEffect } from 'react';
import {
  Ticket,
  User as UserIcon,
  Mail,
  Zap,
  BookOpen,
  Calendar,
  Layers,
  ShieldCheck,
  QrCode,
  Download,
  CheckCircle2,
  ChevronDown,
  Bell
} from 'lucide-react';
import { User } from '../types.js';
import { api } from '../lib/api.js';

interface NavbarProps {
  currentUser?: User;
  allUsers?: User[];
  onUserChange?: (user: User) => void;
  onSelectUser?: (user: User) => void;
  currentView?: string;
  onNavigate?: (view: string) => void;
  activeTab?: string;
  setActiveTab?: (tab: any) => void;
  unreadEmailCount?: number;
  unreadNotificationCount?: number;
  onOpenEmailInbox?: () => void;
  onOpenEmails?: () => void;
  onOpenNotifications?: () => void;
  onOpenScanner?: () => void;
  onOpenQRScanner?: () => void;
  onOpenZipExport?: () => void;
  onOpenExportZip?: () => void;
  onOpenSystemDesign?: () => void;
  onOpenConcurrencyLab?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser = {
    id: 'cust_1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  allUsers: propUsers,
  onUserChange,
  onSelectUser,
  currentView,
  onNavigate,
  activeTab,
  setActiveTab,
  unreadEmailCount = 0,
  unreadNotificationCount = 0,
  onOpenEmailInbox,
  onOpenEmails,
  onOpenNotifications,
  onOpenScanner,
  onOpenQRScanner,
  onOpenZipExport,
  onOpenExportZip,
  onOpenSystemDesign,
  onOpenConcurrencyLab
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [usersList, setUsersList] = useState<User[]>(propUsers || []);

  useEffect(() => {
    if (propUsers && propUsers.length > 0) {
      setUsersList(propUsers);
    } else {
      api.getUsers()
        .then(res => {
          if (res?.users) setUsersList(res.users);
        })
        .catch(() => {
          // fallback default list
          setUsersList([
            currentUser,
            {
              id: 'cust_2',
              name: 'Pooja Patel',
              email: 'pooja.patel@example.com',
              role: 'customer',
              avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 'org_1',
              name: 'Vikram Malhotra',
              email: 'vikram.events@example.com',
              role: 'organiser',
              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 'admin_1',
              name: 'Kabir Mehta',
              email: 'kabir.admin@stagepass.internal',
              role: 'admin',
              avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
            }
          ]);
        });
    }
  }, [propUsers]);

  const active = currentView || activeTab || 'explore';

  const navigateTo = (viewName: string) => {
    if (onNavigate) onNavigate(viewName);
    if (setActiveTab) setActiveTab(viewName);
  };

  const handleSelectUser = (user: User) => {
    if (onUserChange) onUserChange(user);
    if (onSelectUser) onSelectUser(user);
    setShowUserMenu(false);
  };

  const handleEmails = onOpenEmailInbox || onOpenEmails || (() => {});
  const handleScanner = onOpenScanner || onOpenQRScanner || (() => {});
  const handleExportZip = onOpenZipExport || onOpenExportZip || (() => {});
  const handleSystemDesign = onOpenSystemDesign || (() => navigateTo('system-design'));
  const handleConcurrencyLab = onOpenConcurrencyLab || (() => navigateTo('concurrency-lab'));

  return (
    <header className="sticky top-0 z-40 bg-[#0F0F11] border-b border-white/10 text-[#D1D1D1] shadow-2xl backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div
            className="flex items-center gap-3 cursor-pointer select-none group"
            onClick={() => navigateTo('explore')}
          >
            <div className="w-8 h-8 bg-[#C5A059] rounded-sm transform rotate-45 flex items-center justify-center shadow-md shadow-[#C5A059]/20 group-hover:scale-105 transition-transform">
              <div className="w-3.5 h-3.5 bg-[#0A0A0B] rounded-sm transform -rotate-45 flex items-center justify-center">
                <Ticket className="w-2.5 h-2.5 text-[#C5A059]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg text-white tracking-widest uppercase font-semibold">StagePass</span>
                <span className="text-[9px] uppercase tracking-[0.2em] text-[#C5A059] px-2 py-0.5 rounded border border-[#C5A059]/30 bg-[#C5A059]/10 font-bold hidden sm:inline-block">
                  Live Ticketing
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 tracking-wider uppercase font-mono">Real-Time Seat Locks</p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-[#0A0A0B]/90 p-1 rounded-xl border border-white/10">
            <button
              id="nav-tab-events"
              onClick={() => navigateTo('explore')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'explore' || active === 'events'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 font-medium'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Shows & Movies
            </button>

            <button
              id="nav-tab-my-tickets"
              onClick={() => navigateTo('my-tickets')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'my-tickets'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 font-medium'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              My Tickets
            </button>

            <button
              id="nav-tab-organiser"
              onClick={() => navigateTo('organiser')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'organiser'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 font-medium'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Organiser Hub
            </button>

            <button
              id="nav-tab-admin"
              onClick={() => navigateTo('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'admin'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 font-medium'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </button>

            <button
              id="nav-tab-concurrency"
              onClick={handleConcurrencyLab}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'concurrency-lab' || active === 'concurrency'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-[#C5A059] hover:text-white hover:bg-[#C5A059]/10 font-medium'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Concurrency Lab
            </button>

            <button
              id="nav-tab-system-design"
              onClick={handleSystemDesign}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs tracking-wide transition-all ${
                active === 'system-design'
                  ? 'bg-[#C5A059] text-[#0A0A0B] font-bold shadow-sm'
                  : 'text-emerald-400 hover:text-emerald-300 hover:bg-white/5 font-medium'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              System Specs
            </button>
          </nav>

          {/* Quick Action Bar (QR Scanner, Email Inbox, User Switcher, Download Zip) */}
          <div className="flex items-center gap-2">
            {/* Gate Scanner */}
            <button
              id="btn-gate-scanner"
              onClick={handleScanner}
              title="Venue Gate QR Scanner"
              className="p-2 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#C5A059]" />
              <span className="hidden sm:inline">Gate Scanner</span>
            </button>

            {/* In-App Notifications Bell */}
            <button
              id="btn-notifications"
              onClick={onOpenNotifications}
              className="relative p-2 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
              title="System & Booking Notifications"
            >
              <Bell className="w-4 h-4 text-[#C5A059]" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 h-4 bg-[#C5A059] text-[#0A0A0B] rounded-full text-[10px] font-black flex items-center justify-center animate-bounce shadow-md">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {/* Email Inbox Simulator */}
            <button
              id="btn-email-inbox"
              onClick={handleEmails}
              className="relative p-2 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
              title="Simulated Customer Email Inbox"
            >
              <Mail className="w-4 h-4 text-[#C5A059]" />
              {unreadEmailCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 h-4 bg-emerald-500 text-white rounded-full text-[10px] font-black flex items-center justify-center animate-pulse shadow-md">
                  {unreadEmailCount}
                </span>
              )}
            </button>

            {/* Export Code Zip */}
            <button
              id="btn-export-zip"
              onClick={handleExportZip}
              title="Download Complete Source Code ZIP"
              className="p-2 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#C5A059]" />
              <span className="hidden xl:inline">Export ZIP</span>
            </button>

            {/* Role Switcher Pill */}
            <div className="relative">
              <button
                id="btn-user-switcher"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#141416] hover:bg-white/10 border border-white/10 transition-all text-left cursor-pointer"
              >
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                  alt={currentUser?.name || 'User'}
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-[#C5A059]/50"
                />
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-semibold text-white flex items-center gap-1">
                    {currentUser?.name || 'User'}
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                        currentUser?.role === 'admin'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : currentUser?.role === 'organiser'
                          ? 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {currentUser?.role || 'customer'}
                    </span>
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div
                  id="user-menu-dropdown"
                  className="absolute right-0 mt-2 w-72 bg-[#0F0F11] border border-white/15 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-3 py-1.5 border-b border-white/10">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#C5A059] font-bold">Switch Test Persona</p>
                    <p className="text-xs text-zinc-400 mt-0.5">Test different roles and simultaneous booking accounts:</p>
                  </div>
                  <div className="max-h-64 overflow-y-auto py-1">
                    {(usersList || []).map(u => (
                      <button
                        key={u.id}
                        onClick={() => handleSelectUser(u)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-white/5 transition-colors cursor-pointer ${
                          u.id === currentUser?.id ? 'bg-[#C5A059]/10 text-[#C5A059] font-bold border-l-2 border-[#C5A059]' : 'text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img src={u.avatar} alt={u.name} className="w-7 h-7 rounded-full object-cover" />
                          <div>
                            <div className="font-semibold text-white">{u.name}</div>
                            <div className="text-[10px] text-zinc-500 capitalize">{u.role} • {u.email}</div>
                          </div>
                        </div>
                        {u.id === currentUser?.id && <CheckCircle2 className="w-4 h-4 text-[#C5A059] shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1 border-t border-white/10 no-scrollbar">
          <button
            onClick={() => navigateTo('explore')}
            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap ${
              active === 'explore' || active === 'events' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'text-zinc-400'
            }`}
          >
            Shows
          </button>
          <button
            onClick={() => navigateTo('my-tickets')}
            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap ${
              active === 'my-tickets' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'text-zinc-400'
            }`}
          >
            My Passes
          </button>
          <button
            onClick={() => navigateTo('organiser')}
            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap ${
              active === 'organiser' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'text-zinc-400'
            }`}
          >
            Organiser
          </button>
          <button
            onClick={() => navigateTo('admin')}
            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap ${
              active === 'admin' ? 'bg-[#C5A059] text-[#0A0A0B]' : 'text-zinc-400'
            }`}
          >
            Admin
          </button>
          <button
            onClick={handleConcurrencyLab}
            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap text-[#C5A059]`}
          >
            Concurrency
          </button>
        </div>
      </div>
    </header>
  );
};
