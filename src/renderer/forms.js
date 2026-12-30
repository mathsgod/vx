const { children, fieldName } = require("./binding");

const supportedFields = new Set([
  "hidden", "el-switch", "el-checkbox", "checkbox", "el-checkbox-group", "radio",
  "el-radio-group", "el-select", "select", "el-input-number", "number", "el-date-picker",
  "date", "vxTree", "FormTinymce", "el-upload", "file", "password", "el-password",
  "el-textarea", "textarea", "el-input", "text", "email", "tel", "search"
]);

function validFields(node) {
  return children(node).every(child => {
    if (!child || typeof child !== "object") return true;
    if (!child.$formkit) return validFields(child);
    return supportedFields.has(child.$formkit) && fieldName(child.name);
  });
}

function fieldsOf(node) {
  const fields = [];
  for (const child of children(node)) {
    if (!child || typeof child !== "object") continue;
    if (child.$formkit && fieldName(child.name)) fields.push(child);
    else fields.push(...fieldsOf(child));
  }
  return fields;
}

function optionsOf(field) {
  const options = field.options || [];
  return Object.entries(options).map(([key, option]) => {
    if (option != null && typeof option === "object") return option;
    return { label: String(option), value: Array.isArray(options) ? Number(key) : key };
  });
}

function formValues(form) {
  const values = {};
  for (const field of fieldsOf(form)) {
    const name = field.name;
    let value = form.value?.[name] ?? field.value;
    if (field.multiple || ["el-checkbox-group", "vxTree"].includes(field.$formkit)) {
      value = Array.isArray(value) ? value.slice() : [];
    } else if (["el-switch", "el-checkbox", "checkbox"].includes(field.$formkit)) {
      value = [true, 1, "1", "true"].includes(value);
    } else if (["el-input-number", "number"].includes(field.$formkit)) {
      value = value == null || value === "" ? undefined : Number(value);
    }
    values[name] = value;
  }
  return values;
}

function multipart(body) {
  const data = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (Array.isArray(value)) value.forEach(item => data.append(key + "[]", item));
    else if (value != null) data.append(key, value);
  }
  return data;
}

function submission(values, original, changesOnly) {
  const body = {};
  for (const [key, value] of Object.entries(values)) {
    if (changesOnly && JSON.stringify(value) === JSON.stringify(original[key])) continue;
    if (value !== undefined || original[key] !== undefined) body[key] = value ?? null;
  }
  return body;
}

const patterns = {
  containUpper: /[A-Z]/,
  containLower: /[a-z]/,
  containNumber: /[0-9]/,
  containSpecial: /[^a-zA-Z0-9]/,
};

function rulesFor(field, values) {
  const rules = [];
  const label = field.label || field.name;
  const messages = field["validation-messages"] || {};
  for (const token of String(field.validation || "").split("|")) {
    const [name, arg] = token.split(":");
    const message = messages[name];
    if (name === "required") rules.push({ required: true, message: message || label + " is required" });
    if (name === "email") rules.push({ type: "email", message: message || "Enter a valid email address" });
    if (name === "length") rules.push({ min: Number(arg), message: message || label + " is too short" });
    if (Object.prototype.hasOwnProperty.call(patterns, name)) {
      rules.push({ pattern: patterns[name], message: message || label + " is invalid" });
    }
    if (name === "confirm") {
      const other = arg || field.name.replace(/_confirm$/, "");
      rules.push({ validator: (_, value, callback) => {
        if (value !== values[other]) callback(new Error(message || label + " does not match"));
        else callback();
      } });
    }
  }
  return rules;
}
module.exports = { validFields, multipart, fieldsOf, optionsOf, formValues, submission, rulesFor };
