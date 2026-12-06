export class TimeOfDayOptions {
  static Labels = Object.freeze(['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Evening', 'Night', 'Midnight']);

  static Default = 'Morning';

  /**
   * @param {*} value
   * @returns {string}
   */
  static labelOrDefault(value) {
    return TimeOfDayOptions.Labels.includes(value) ? value : TimeOfDayOptions.Default;
  }
}
