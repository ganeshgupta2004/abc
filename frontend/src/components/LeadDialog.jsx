import { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function LeadDialog({ open, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    client_name: '',
    event_date: '',
    location: '',
    contact_number: '',
    assigned_to: '',
    notes: ''
  });
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchFollowers();
    }
  }, [open]);

  const fetchFollowers = async () => {
    try {
      const response = await axios.get(`${API}/users/followers`);
      setFollowers(response.data);
    } catch (error) {
      console.error('Failed to fetch followers:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/leads`, formData);
      toast.success('Lead added successfully!');
      onSuccess();
      onClose();
      setFormData({
        client_name: '',
        event_date: '',
        location: '',
        contact_number: '',
        assigned_to: '',
        notes: ''
      });
    } catch (error) {
      console.error('Failed to create lead:', error);
      toast.error(error.response?.data?.detail || 'Failed to add lead');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="lead-dialog">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-stone-800">Add New Lead</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          <div className="space-y-2">
            <Label htmlFor="client_name" className="text-stone-700 font-medium">
              Client Name *
            </Label>
            <Input
              id="client_name"
              value={formData.client_name}
              onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
              required
              className="border-stone-300"
              data-testid="lead-client-name-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="event_date" className="text-stone-700 font-medium">
                Event Date *
              </Label>
              <Input
                id="event_date"
                type="date"
                value={formData.event_date}
                onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                required
                className="border-stone-300"
                data-testid="lead-event-date-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_number" className="text-stone-700 font-medium">
                Contact Number *
              </Label>
              <Input
                id="contact_number"
                type="tel"
                value={formData.contact_number}
                onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
                required
                className="border-stone-300"
                data-testid="lead-contact-number-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location" className="text-stone-700 font-medium">
              Location *
            </Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              required
              className="border-stone-300"
              data-testid="lead-location-input"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="assigned_to" className="text-stone-700 font-medium">
              Assign To
            </Label>
            <Select
              value={formData.assigned_to}
              onValueChange={(value) => setFormData({ ...formData, assigned_to: value })}
            >
              <SelectTrigger className="border-stone-300" data-testid="lead-assigned-to-select">
                <SelectValue placeholder="Select a Lead Follower" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {followers.map((follower) => (
                  <SelectItem key={follower.id} value={follower.id}>
                    {follower.name} ({follower.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-stone-700 font-medium">
              Notes
            </Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="border-stone-300 resize-none"
              data-testid="lead-notes-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="border-stone-300"
              data-testid="lead-cancel-button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-amber-600 hover:bg-amber-700 text-white"
              data-testid="lead-submit-button"
            >
              {loading ? 'Adding...' : 'Add Lead'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
