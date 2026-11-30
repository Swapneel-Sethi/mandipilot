# MandiPilot data contract

## Farmer lots CSV

Required columns:

```text
lot_id
farmer_name
crop
quantity_kg
grade
origin
current_destination_id
```

Grade values are A, B or C.

## Destination input

Each destination has:

```text
id
name
type
location
price_per_kg
capacity_kg
transport_per_kg
storage_per_kg
payment_days
minimum_grade
```

## Source handling

The demo marks market values as synthetic. A judging version should attach source name, source date and jurisdiction to every imported market snapshot.
