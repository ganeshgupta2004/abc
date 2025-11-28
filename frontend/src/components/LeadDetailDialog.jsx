import { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, MapPin, Phone, Clock, User } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const STATUS_OPTIONS = [
  { value: 'all_leads', label: 'All Leads' },
  { value: 'ringing', label: 'Ringing' },
  { value: 'quotation_sent', label: 'Quotation Sent' },
  { value: 'booking_done', label: 'Booking Done' },
  { value: 'blacklisted', label: 'Blacklisted' }
];

export default function LeadDetailDialog({ lead, open, onClose, onUpdate, userRole }) {
  const [status, setStatus] = useState(lead.status);
  const [notes, setNotes] = useState(lead.notes || '');
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchActivities();
    }
  }, [open]);

  const fetchActivities = async () => {
    try {
      const response = await axios.get(`${API}/leads/${lead.id}/activities`);
      setActivities(response.data);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    }
  };

  const handleUpdate = async () => {
    setLoading(true);

    try {
      await axios.patch(`${API}/leads/${lead.id}`, {
        status,
        notes
      });
      toast.success('Lead updated successfully!');
      onUpdate();
    } catch (error) {
      console.error('Failed to update lead:', error);
      toast.error(error.response?.data?.detail || 'Failed to update lead');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="lead-detail-dialog">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-stone-800">Lead Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Lead Information */}
          <div className="bg-stone-50 rounded-xl p-5 space-y-3">
            <h3 className="text-xl font-bold text-stone-800 mb-4">{lead.client_name}</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center text-sm text-stone-700">
                <Calendar className="w-4 h-4 mr-3 text-amber-600" />
                <div>
                  <p className="text-xs text-stone-500 mb-0.5">Event Date</p>
                  <p className="font-medium">{lead.event_date}</p>
                </div>
              </div>

              <div className="flex items-center text-sm text-stone-700">
                <Phone className="w-4 h-4 mr-3 text-amber-600" />
                <div>
                  <p className="text-xs text-stone-500 mb-0.5">Contact</p>
                  <p className="font-medium">{lead.contact_number}</p>
                </div>
              </div>

              <div className="flex items-center text-sm text-stone-700">
                <MapPin className="w-4 h-4 mr-3 text-amber-600" />
                <div>
                  <p className="text-xs text-stone-500 mb-0.5">Location</p>
                  <p className="font-medium">{lead.location}</p>
                </div>
              </div>

              <div className="flex items-center text-sm text-stone-700">
                <Clock className="w-4 h-4 mr-3 text-amber-600" />
                <div>
                  <p className="text-xs text-stone-500 mb-0.5">Created At</p>
                  <p className="font-medium">
                    {format(new Date(lead.created_at), 'MMM dd, yyyy • hh:mm a')}
                  </p>
                </div>
              </div>
            </div>

            {lead.assigned_to_name && (
              <div className="flex items-center text-sm text-stone-700 pt-2">
                <User className="w-4 h-4 mr-3 text-amber-600" />
                <div>
                  <p className="text-xs text-stone-500 mb-0.5">Assigned To</p>
                  <p className="font-medium">{lead.assigned_to_name}</p>
                </div>
              </div>
            )}
          </div>

          {/* Status Update */}
          <div className="space-y-2">
            <Label className="text-stone-700 font-medium">Lead Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="border-stone-300" data-testid="lead-status-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-stone-700 font-medium">Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="border-stone-300 resize-none"
              placeholder="Add notes about this lead..."
              data-testid="lead-notes-textarea"
            />
          </div>

          {/* Activity History */}
          <div className="space-y-3">
            <h4 className="font-semibold text-stone-800">Activity History</h4>
            <div className="bg-stone-50 rounded-xl p-4 max-h-64 overflow-y-auto" data-testid="activity-history">
              {activities.length === 0 ? (
                <p className="text-sm text-stone-500 text-center py-4">No activity yet</p>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="bg-white rounded-lg p-3 border border-stone-200"
                      data-testid={`activity-${activity.id}`}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <p className="font-medium text-stone-800 text-sm">{activity.user_name}</p>
                        <p className="text-xs text-stone-500">
                          {format(new Date(activity.timestamp), 'MMM dd, hh:mm a')}
                        </p>
                      </div>
                      <p className="text-xs text-stone-600">
                        {activity.action === 'status_change' && (
                          <span>
                            Changed status from <span className="font-semibold">{activity.old_value}</span> to{' '}
                            <span className="font-semibold">{activity.new_value}</span>
                          </span>
                        )}
                        {activity.action === 'note_added' && (
                          <span>Added note: {activity.notes}</span>
                        )}
                        {activity.action === 'assignment_change' && (
                          <span>
                            Reassigned from <span className="font-semibold">{activity.old_value}</span> to{' '}
                            <span className="font-semibold">{activity.new_value}</span>
                          </span>
                        )}
                        {activity.action === 'lead_created' && (
                          <span>Created lead</span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="border-stone-300"
              data-testid="lead-detail-close-button"
            >
              Close
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={loading}
              className="bg-amber-600 hover:bg-amber-700 text-white"
              data-testid="lead-detail-update-button"
            >
              {loading ? 'Updating...' : 'Update Lead'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
