# Booking and admin panel

This branch (`feature/booking-admin`) keeps the full application: the public site, visit booking, the API and the `/admin` dashboard. `master` has the public site only.

## Visit booking (public site)

A visitor picks a department (jewelry parts, yarn, art supplies, sewing, gifts), a day and a time, and leaves a name, phone number and optional note.

- **Single visit:** one 30-minute slot, up to 60 days ahead.
- **Regular visit:** the same hour weekly, every two weeks or monthly, up to 180 days ahead.
- A slot takes one visitor, needs one hour's notice and follows the opening hours and `booking.closedDates`.
- A request is stored as *pending* until the owner confirms it.

Possible uses: a quiet one-to-one visit for help choosing materials, a fitting slot for jewelry or sewing projects, a standing weekly visit for a regular customer or a group leader, or spreading visitors out on busy days.

## Admin panel (`/admin`)

One shared password (`ADMIN_PASSWORD`).

| Screen | What it does | Possible use |
|---|---|---|
| Overview | Visits per day, occupancy of opening hours, busy hours, new customers, tasks completed | Choosing staffing and opening hours |
| Calendar | See, add, confirm, complete and cancel visits | Running the day; entering phone bookings |
| Tasks | To-dos with a due date and priority | Orders, restocking, follow-up calls |
| Customers | Search by name or phone, private notes, visit history | Remembering a customer's preferences |
| Stock and suppliers | Quantities, low-stock threshold, "ordered" flag, supplier contacts | Knowing what to reorder, and from whom |

It also exports a JSON backup and can load and remove sample data.

## What it does not do

- Nobody is notified by email, SMS or WhatsApp. The owner sees new requests in the open dashboard, which refreshes every 15 seconds.
- No payments or prices: none were found for the store.
- No CAPTCHA or phone verification; requests are only rate limited per address.
- The backup cannot be imported.
- There are no separate staff accounts.

## Running it

See `README.md`. In short: set `ADMIN_PASSWORD` in `.env`, then `docker compose up -d --build`. On a host without a persistent disk, such as Render's free plan, all bookings and dashboard data are lost on restart.

Before using it with real customers: serve it over HTTPS, back up the database, and publish a privacy notice, since it stores names and phone numbers.
