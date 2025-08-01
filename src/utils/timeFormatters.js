export const formatTimeToContact = (milliseconds) => {
  if (!milliseconds || milliseconds === null) {
    return 'N/A';
  }
  
  const minutes = Math.floor(milliseconds / (1000 * 60));
  const hours = Math.floor(milliseconds / (1000 * 60 * 60));
  const days = Math.floor(milliseconds / (1000 * 60 * 60 * 24));
  
  // Less than 1 hour: show in minutes
  if (hours < 1) {
    return `${minutes} min`;
  }
  
  // Less than 24 hours: show in hours with decimal
  if (days < 1) {
    const decimalHours = (milliseconds / (1000 * 60 * 60)).toFixed(1);
    return `${decimalHours} uur`;
  }
  
  // 24 hours or more: show in days and hours
  const remainingHours = hours % 24;
  if (remainingHours > 0) {
    return `${days}d ${remainingHours}u`;
  }
  
  return `${days}d`;
};