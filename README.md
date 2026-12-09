# Dance_studio

## Costume rental catalogue

Fancy Dress and Bharatham collections are served from the Supabase costume
tables at `/fancy-dress` and `/bharatham-costumes`. Admins can manage
categories, costumes, custom detail fields, galleries, publishing, availability
and booking enquiries at `/admin/dashboard/costumes`.

Costume photographs use the existing Cloudinary folders. Booking enquiries are
saved before the visitor is redirected to WhatsApp; the destination is read
from `NEXT_PUBLIC_WHATSAPP_NUMBER`. Rental duration is calculated inclusively
from the selected calendar dates.