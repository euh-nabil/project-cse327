
export async function createNotification(
  supabase,
  forUserId,
  type,
  referenceId,
  message
) {
  await supabase.from("notifications").insert({
    user_id: forUserId,
    type,
    reference_id: referenceId,
    message,
  });
}