/* Field validation shared by the config-file reader. */
(function () {
  const A = window.Arcade;

  const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  const PHONE_CHARS = /^\+?[0-9][0-9\s().-]*$/;

  const isIPv4 = (value) => IPV4.test(value);

  function isPhone(value) {
    if (!PHONE_CHARS.test(value)) return false;
    const digits = value.replace(/\D/g, '').length;
    return digits >= 7 && digits <= 15;
  }

  function required(value, label, max) {
    const v = value.trim();
    if (!v) return `${label} is required.`;
    if (v.length > max) return `${label} must be ${max} characters or fewer.`;
    return undefined;
  }

  const compact = (errors) =>
    Object.fromEntries(Object.entries(errors).filter(([, v]) => v));

  function validatePlant(v) {
    const phone = v.phone.trim();
    return compact ({
      name: required(v.name, 'Plant name', 80),
      location: required(v.location, 'Location', 120),
      phone: !phone ? 'Plant phone number is required.' : !isPhone(phone) ? 'Enter a valid phone number, for example +1 555 0100 200.' : undefined,
    });
  }

  function validatePlc(v) {
    const ip = v.ipAddress.trim();
    return compact ({
      id: required(v.id, 'PLC ID', 80),
      name: required(v.name, 'PLC name', 80),
      type: required(v.type, 'PLC type', 80),
      ipAddress: ip && !isIPv4(ip) ? 'Enter a valid IPv4 address, for example 192.168.10.11.' : undefined,
    });
  }

  function validateSensor(v) {
    return compact ({
      name: required(v.name, 'Sensor name', 80),
      type: required(v.type, 'Sensor type', 80),
      memoryAddress: required(v.memoryAddress, 'Memory address', 80),
    });
  }

  A.data.validation = { isIPv4, isPhone, validatePlant, validatePlc, validateSensor };
})();
