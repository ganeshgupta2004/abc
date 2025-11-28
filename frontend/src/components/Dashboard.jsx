import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { LogOut, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import LeadCard from './LeadCard';
import LeadDialog from './LeadDialog';
import UserManagement from './UserManagement';
import LeadDetailDialog from './LeadDetailDialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const STATUS_LABELS = {
  all_leads: 'All Leads',
  ringing: 'Ringing',
  quotation_sent: 'Quotation Sent',
  booking_done: 'Booking Done',
  blacklisted: 'Blacklisted'
};

export default function Dashboard({ user, onLogout }) {
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showLeadDialog, setShowLeadDialog] = useState(false);
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [leadsRes, statsRes] = await Promise.all([
        axios.get(`${API}/leads`),
        axios.get(`${API}/stats`)
      ]);
      setLeads(leadsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleLeadClick = (lead) => {
    setSelectedLead(lead);
    setShowDetailDialog(true);
  };

  const handleLeadUpdate = async () => {
    await fetchData();
    setShowDetailDialog(false);
    setSelectedLead(null);
  };

  const filterLeadsByStatus = (status) => {
    if (status === 'all_leads') {
      return leads;
    }
    return leads.filter(lead => lead.status === status);
  };

  const separateLeadsByDate = (leadsToFilter) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayLeads = [];
    const olderLeads = [];

    leadsToFilter.forEach(lead => {
      const leadDate = new Date(lead.created_at);
      leadDate.setHours(0, 0, 0, 0);

      if (leadDate.getTime() === today.getTime()) {
        todayLeads.push(lead);
      } else {
        olderLeads.push(lead);
      }
    });

    return { todayLeads, olderLeads };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-neutral-50">
        <div className="text-lg text-neutral-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="bg-white border-b border-stone-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-stone-800">Ankit Studios</h1>
              <p className="text-sm text-stone-600 mt-1">
                Welcome, <span className="font-semibold">{user.name}</span> • {user.role === 'admin' ? 'Admin / Lead Putter' : 'Lead Follower'}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {user.role === 'admin' && (
                <>
                  <Button
                    onClick={() => setShowUserDialog(true)}
                    className="bg-stone-700 hover:bg-stone-800 text-white h-10 px-4 rounded-lg shadow-md"
                    data-testid="manage-users-button"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    <span className="hidden sm:inline">Users</span>
                  </Button>
                  <Button
                    onClick={() => setShowLeadDialog(true)}
                    className="bg-amber-600 hover:bg-amber-700 text-white h-10 px-4 rounded-lg shadow-md"
                    data-testid="add-lead-button"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    <span className="hidden sm:inline">Add Lead</span>
                  </Button>
                </>
              )}
              <Button
                onClick={onLogout}
                variant="outline"
                className="border-stone-300 text-stone-700 hover:bg-stone-100 h-10 px-4 rounded-lg"
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <div
              key={key}
              className="bg-white rounded-xl p-4 sm:p-5 border border-stone-200 shadow-sm hover:shadow-md transition-shadow"
              data-testid={`stat-${key}`}
            >
              <p className="text-xs sm:text-sm text-stone-600 font-medium mb-1">{label}</p>
              <p className="text-2xl sm:text-3xl font-bold text-stone-800">
                {stats[key] || 0}
              </p>
            </div>
          ))}
        </div>

        {/* Lead Columns */}
        <div className="space-y-6 sm:space-y-8">
          {Object.entries(STATUS_LABELS).map(([status, label]) => {
            const statusLeads = filterLeadsByStatus(status);
            const { todayLeads, olderLeads } = separateLeadsByDate(statusLeads);

            return (
              <div key={status} className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-amber-100 to-orange-100 px-4 sm:px-6 py-4 border-b border-stone-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg sm:text-xl font-bold text-stone-800">{label}</h2>
                    <span className="bg-white px-3 py-1 rounded-full text-sm font-semibold text-stone-700 shadow-sm">
                      {statusLeads.length}
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-6">
                  {statusLeads.length === 0 ? (
                    <p className="text-center text-stone-500 py-8" data-testid={`empty-${status}`}>
                      No leads in this category
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {todayLeads.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold text-stone-700 mb-3 uppercase tracking-wide">
                            Today's Leads
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {todayLeads.map(lead => (
                              <LeadCard
                                key={lead.id}
                                lead={lead}
                                onClick={() => handleLeadClick(lead)}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {olderLeads.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold text-stone-700 mb-3 uppercase tracking-wide">
                            Older Leads
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {olderLeads.map(lead => (
                              <LeadCard
                                key={lead.id}
                                lead={lead}
                                onClick={() => handleLeadClick(lead)}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Dialogs */}
      {showLeadDialog && (
        <LeadDialog
          open={showLeadDialog}
          onClose={() => setShowLeadDialog(false)}
          onSuccess={fetchData}
        />
      )}

      {showUserDialog && (
        <UserManagement
          open={showUserDialog}
          onClose={() => setShowUserDialog(false)}
        />
      )}

      {showDetailDialog && selectedLead && (
        <LeadDetailDialog
          lead={selectedLead}
          open={showDetailDialog}
          onClose={() => {
            setShowDetailDialog(false);
            setSelectedLead(null);
          }}
          onUpdate={handleLeadUpdate}
          userRole={user.role}
        />
      )}
    </div>
  );
}
