import { Calendar, MapPin, Phone, User, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function LeadCard({ lead, onClick }) {
  return (
    <div
      onClick={onClick}
      className="bg-white border border-stone-200 rounded-xl p-4 hover:shadow-lg transition-all duration-200 cursor-pointer hover:border-amber-300"
      data-testid={`lead-card-${lead.id}`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <h3 className="font-semibold text-stone-800 text-base leading-tight">
            {lead.client_name}
          </h3>
          {lead.assigned_to_name && (
            <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-medium">
              {lead.assigned_to_name}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center text-xs text-stone-600">
            <Calendar className="w-3.5 h-3.5 mr-2 text-amber-600" />
            <span>{lead.event_date}</span>
          </div>

          <div className="flex items-center text-xs text-stone-600">
            <MapPin className="w-3.5 h-3.5 mr-2 text-amber-600" />
            <span className="truncate">{lead.location}</span>
          </div>

          <div className="flex items-center text-xs text-stone-600">
            <Phone className="w-3.5 h-3.5 mr-2 text-amber-600" />
            <span>{lead.contact_number}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100">
          <div className="flex items-center text-xs text-stone-500">
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            <span>
              {format(new Date(lead.created_at), 'MMM dd, yyyy • hh:mm a')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
