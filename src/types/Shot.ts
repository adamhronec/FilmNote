export interface Shot {
  id: string;
  film_roll_id: string;
  frame_number: number;
  aperture: string;
  shutter_speed: string;
  note: string | null;
  created_at: string;
  reference_image_uri: string;
}
