//! doorplate for the browser: one function, `parse`, that takes an address
//! as UTF-8 and leaves a JSON string in a buffer the page reads back.
//!
//! No `wasm-bindgen`: the page needs only four exports (`alloc`, `dealloc`,
//! `parse`, `result_ptr`) and a few lines of JavaScript, so the build is
//! `cargo build --target wasm32-unknown-unknown` and nothing else.
//!
//! `parse_batch` parses many rows in one call for the page's CSV section, and writes the same columns
//! as `doorplate parse-file` (`json::COLUMNS`).
//!
//! `anonymize_batch` is the page's "Anonymize" mode for a CSV file: it rewrites many values with
//! `doorplate::Anonymizer`, the same shape-keeping obfuscation as `doorplate anonymize`.
//!
//! `tag` and `parse_tokens` are the usaddress-style views (`doorplate parse --tag` and `--usaddress`).
//!
//! Parser settings: `parser_new` makes a parser with options (`{"default_state": "FL"}`) and answers
//! `{"handle": n}`; `parser_select(n)` makes every later call use it, and `parser_free(n)` drops it. Handle 0 is
//! the default parser, selected at start, so a page that never selects sees no change.
//!
//! The JSON is the command-line tool's record (`json::record`, so the demo
//! cannot disagree with `doorplate parse`) plus `spans`: each component's
//! range in the input, in UTF-16 units, which is how JavaScript indexes a
//! string.

use std::cell::{Cell, RefCell};

use doorplate::{Anonymizer, FieldName, Fields, ParseError, ParseOptions, ParsedAddress, Parser};
use serde_json::{json, Value};

// The command-line tool's JSON builder, compiled in as is (it needs only
// `doorplate` and `serde_json`), so the demo and `doorplate parse` print the
// same record from one source file. The tool's other views go unused here.
#[allow(dead_code)]
#[path = "../../doorplate-cli/src/json.rs"]
mod json;

thread_local! {
    static DEFAULT: Parser = Parser::new();
    /// Parsers made by `parser_new`, by handle; slot 0 stands for `DEFAULT` and stays empty. A freed slot is never
    /// reused, so a stale handle is refused rather than reaching another parser.
    static PARSERS: RefCell<Vec<Option<Parser>>> = const { RefCell::new(Vec::new()) };
    static CURRENT: Cell<usize> = const { Cell::new(0) };
    static RESULT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

/// Run `f` with the selected parser (the default one when handle 0 or a freed handle is selected).
fn with_parser<R>(f: impl FnOnce(&Parser) -> R) -> R {
    let i = CURRENT.get();
    PARSERS.with(|ps| match ps.borrow().get(i).and_then(Option::as_ref) {
        Some(p) => f(p),
        None => DEFAULT.with(f),
    })
}

/// `{"default_state": "FL"}` (the key missing or null for none) to a new parser's handle: `{"handle": n}`, or
/// `{"error": ".."}` for a `default_state` that is not a US state, DC or territory.
fn run_parser_new(json_text: &str) -> String {
    let Ok(Value::Object(m)) = serde_json::from_str::<Value>(json_text) else {
        return json!({ "error": "parser options must be a JSON object" }).to_string();
    };
    let mut options = ParseOptions::new();
    match m.get("default_state") {
        None | Some(Value::Null) => {}
        Some(Value::String(s)) => options = options.default_state(s.as_str()),
        Some(_) => return json!({ "error": "default_state must be a string" }).to_string(),
    }
    match Parser::with_options(options) {
        Ok(p) => PARSERS.with(|ps| {
            let mut ps = ps.borrow_mut();
            if ps.is_empty() {
                ps.push(None);
            }
            ps.push(Some(p));
            json!({ "handle": ps.len() - 1 }).to_string()
        }),
        Err(e) => json!({ "error": e.to_string() }).to_string(),
    }
}

/// The offset of byte `i` of `s` counted in UTF-16 units.
fn utf16(s: &str, i: usize) -> usize {
    s.get(..i).map_or(0, |p| p.encode_utf16().count())
}

fn field_name(f: Option<FieldName>) -> Value {
    match f {
        None => Value::Null,
        Some(FieldName::Line1) => json!("line1"),
        Some(FieldName::Line2) => json!("line2"),
        Some(FieldName::City) => json!("city"),
        Some(FieldName::State) => json!("state"),
        Some(FieldName::Zip) => json!("zip"),
    }
}

/// Each component's range, in UTF-16 units of the text it indexes: the input
/// for one line, or the named field for `parse_fields` (`field` says which).
fn spans(a: &ParsedAddress) -> Vec<Value> {
    a.source
        .spans
        .iter()
        .map(|c| {
            let text = match c.span.field {
                None => a.source.original.as_str(),
                Some(f) => a
                    .source
                    .fields
                    .as_ref()
                    .and_then(|x| x.get(f))
                    .unwrap_or_default(),
            };
            json!({
                "component": format!("{:?}", c.component),
                "field": field_name(c.span.field),
                "start": utf16(text, c.span.start),
                "end": utf16(text, c.span.end),
            })
        })
        .collect()
}

fn record(result: Result<ParsedAddress, ParseError>, input: &str) -> String {
    let v = match result {
        Ok(a) => {
            let mut v = serde_json::to_value(json::record(&a)).unwrap_or(Value::Null);
            if let Value::Object(m) = &mut v {
                m.insert("spans".into(), Value::Array(spans(&a)));
            }
            v
        }
        Err(e) => json!({ "input": input, "error": e.to_string() }),
    };
    v.to_string()
}

fn run(input: &str) -> String {
    record(with_parser(|p| p.parse(input)), input)
}

/// `doorplate parse --tag`'s record (`tag`, `address_type`, `usaddress_type`, `repeated_labels`), or
/// `{"input", "error"}` for input with no address text.
fn run_tag(input: &str) -> String {
    match with_parser(|p| p.parse(input)) {
        Ok(a) => json::tag_record(input, Some(&a)).to_string(),
        Err(e) => json!({ "input": input, "error": e.to_string() }).to_string(),
    }
}

/// `doorplate parse --usaddress`'s record (`tags`: `[text, label, start, end]`, byte offsets), or
/// `{"input", "error"}` for input with no address text.
fn run_tokens(input: &str) -> String {
    match with_parser(|p| p.parse(input)) {
        Ok(a) => json::usaddress_record(input, &a.to_usaddress_tags()).to_string(),
        Err(e) => json!({ "input": input, "error": e.to_string() }).to_string(),
    }
}

/// `{"line1": ..., "line2": ..., "city": ..., "state": ..., "zip": ...}`, any
/// of them missing or null, as `Parser::parse_fields` takes them.
fn run_fields(json_text: &str) -> String {
    let Ok(Value::Object(m)) = serde_json::from_str::<Value>(json_text) else {
        return json!({ "input": "", "error": "fields must be a JSON object" }).to_string();
    };
    let get = |k: &str| m.get(k).and_then(Value::as_str).map(str::to_string);
    let fields = Fields {
        line1: get("line1"),
        line2: get("line2"),
        city: get("city"),
        state: get("state"),
        zip: get("zip"),
    };
    record(with_parser(|p| p.parse_fields(&fields)), "")
}

/// Many rows in one call (the CSV section of the demo page): `{"mode": "line", "rows": ["123 MAIN ST,
/// MIAMI FL", ...]}` for one-line addresses, or `{"mode": "fields", "rows": [[line1, line2, city, state,
/// zip], ...]}` with any entry null, as `Parser::parse_fields` takes them. The answer is
/// `{"columns": [...], "rows": [[...], null, ...]}`: the columns of `doorplate parse-file`, one array
/// of strings per row, and null for a row with no address text.
fn run_batch(json_text: &str) -> String {
    let Ok(Value::Object(m)) = serde_json::from_str::<Value>(json_text) else {
        return json!({ "error": "the batch must be a JSON object" }).to_string();
    };
    let Some(Value::Array(rows)) = m.get("rows") else {
        return json!({ "error": "the batch needs a `rows` array" }).to_string();
    };
    let fields_mode = m.get("mode").and_then(Value::as_str) == Some("fields");
    let out: Vec<Value> = with_parser(|p| {
        rows.iter()
            .map(|row| {
                let parsed = if fields_mode {
                    let cell = |i: usize| row.get(i).and_then(Value::as_str).map(str::to_string);
                    p.parse_fields(&Fields {
                        line1: cell(0),
                        line2: cell(1),
                        city: cell(2),
                        state: cell(3),
                        zip: cell(4),
                    })
                } else {
                    p.parse(row.as_str().unwrap_or(""))
                };
                match parsed {
                    Ok(a) => json!(json::row(&a)),
                    Err(_) => Value::Null,
                }
            })
            .collect()
    });
    json!({ "columns": json::COLUMNS, "rows": out }).to_string()
}

/// Many values obfuscated in one call (the CSV section's "Anonymize" mode): `{"seed": 123, "rows": ["..", ..]}`,
/// the seed a whole number the page draws from the browser's randomness (a wasm module has no clock or
/// operating-system randomness of its own, so a missing seed is an error, never a quiet default). The
/// answer is `{"rows": [["text", true], ..]}`: the new text and whether the parser reads it like the original
/// (`Anonymized::faithful`). One seed per file, so the same value gets the same replacement in every row.
fn run_anonymize(json_text: &str) -> String {
    let Ok(Value::Object(m)) = serde_json::from_str::<Value>(json_text) else {
        return json!({ "error": "the batch must be a JSON object" }).to_string();
    };
    let Some(seed) = m.get("seed").and_then(Value::as_u64) else {
        return json!({ "error": "the batch needs a whole-number `seed`" }).to_string();
    };
    let Some(Value::Array(rows)) = m.get("rows") else {
        return json!({ "error": "the batch needs a `rows` array" }).to_string();
    };
    let a = Anonymizer::with_seed(seed);
    let out: Vec<Value> = rows
        .iter()
        .map(|v| {
            let r = a.anonymize(v.as_str().unwrap_or(""));
            json!([r.text, r.faithful])
        })
        .collect();
    json!({ "rows": out }).to_string()
}

fn store(out: String) -> usize {
    RESULT.with(|r| {
        let mut r = r.borrow_mut();
        *r = out.into_bytes();
        r.len()
    })
}

/// Reserve `len` bytes for the page to write its input into.
#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut v = Vec::<u8>::with_capacity(len);
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}

/// Free a buffer from [`alloc`] (`len` as it was reserved).
///
/// # Safety
/// `ptr` must come from `alloc(len)` and not be used afterwards.
#[no_mangle]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    drop(Vec::from_raw_parts(ptr, 0, len));
}

/// Parse the `len` bytes at `ptr` (UTF-8). Returns the length of the JSON,
/// which is at [`result_ptr`] until the next call.
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn parse(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run(&String::from_utf8_lossy(bytes)))
}

/// Like [`parse`], for pre-split fields given as a JSON object (UTF-8).
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn parse_fields(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_fields(&String::from_utf8_lossy(bytes)))
}

/// Like [`parse`], for many rows at once (see `run_batch`).
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn parse_batch(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_batch(&String::from_utf8_lossy(bytes)))
}

/// Like [`parse`], for obfuscating many values at once (see `run_anonymize`).
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn anonymize_batch(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_anonymize(&String::from_utf8_lossy(bytes)))
}

/// The usaddress `tag()` view of the `len` bytes at `ptr` (see `run_tag`).
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn tag(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_tag(&String::from_utf8_lossy(bytes)))
}

/// The usaddress `parse()` view, token by token (see `run_tokens`).
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn parse_tokens(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_tokens(&String::from_utf8_lossy(bytes)))
}

/// A parser with settings, from JSON options (see `run_parser_new`). Selects nothing.
///
/// # Safety
/// `ptr` must point to `len` initialized bytes.
#[no_mangle]
pub unsafe extern "C" fn parser_new(ptr: *const u8, len: usize) -> usize {
    let bytes = std::slice::from_raw_parts(ptr, len);
    store(run_parser_new(&String::from_utf8_lossy(bytes)))
}

/// Use parser `handle` for every later call. Returns 1, or 0 (and selects the default parser) when the handle is
/// not live.
#[no_mangle]
pub extern "C" fn parser_select(handle: usize) -> u32 {
    let live =
        handle == 0 || PARSERS.with(|ps| ps.borrow().get(handle).is_some_and(Option::is_some));
    CURRENT.set(if live { handle } else { 0 });
    u32::from(live)
}

/// Drop parser `handle` (0, the default, is never dropped). When it was selected, the default parser is.
#[no_mangle]
pub extern "C" fn parser_free(handle: usize) {
    if handle == 0 {
        return;
    }
    PARSERS.with(|ps| {
        if let Some(slot) = ps.borrow_mut().get_mut(handle) {
            *slot = None;
        }
    });
    if CURRENT.get() == handle {
        CURRENT.set(0);
    }
}

#[no_mangle]
pub extern "C" fn result_ptr() -> *const u8 {
    RESULT.with(|r| r.borrow().as_ptr())
}

#[cfg(test)]
#[allow(clippy::unwrap_used, clippy::indexing_slicing)]
mod tests {
    use super::*;

    fn parsed(input: &str) -> Value {
        serde_json::from_str(&run(input)).unwrap()
    }

    /// The text each span covers, by component, read back with JavaScript's
    /// indexing (UTF-16 units).
    fn covered(input: &str, v: &Value) -> Vec<(String, String)> {
        let units: Vec<u16> = input.encode_utf16().collect();
        v["spans"]
            .as_array()
            .unwrap()
            .iter()
            .map(|s| {
                let (a, b) = (s["start"].as_u64().unwrap(), s["end"].as_u64().unwrap());
                (
                    s["component"].as_str().unwrap().to_string(),
                    String::from_utf16(&units[a as usize..b as usize]).unwrap(),
                )
            })
            .collect()
    }

    #[test]
    fn anonymize_batch_matches_the_library() {
        let out: Value = serde_json::from_str(&run_anonymize(
            r#"{"seed": 7, "rows": ["123 N Bayview Ave Apt 4, Miami FL 33101", "55 Bayview Dr", ""]}"#,
        ))
        .unwrap();
        let a = Anonymizer::with_seed(7);
        let rows = out["rows"].as_array().unwrap();
        assert_eq!(rows.len(), 3);
        for (row, input) in rows.iter().zip([
            "123 N Bayview Ave Apt 4, Miami FL 33101",
            "55 Bayview Dr",
            "",
        ]) {
            let want = a.anonymize(input);
            assert_eq!(row[0], want.text);
            assert_eq!(row[1], want.faithful);
        }
        // One seed for the file: the same street name gets the same replacement in two rows.
        let two: Value = serde_json::from_str(&run_anonymize(
            r#"{"seed": 7, "rows": ["55 Bayview Dr", "77 Bayview Dr"]}"#,
        ))
        .unwrap();
        let name = |i: usize| {
            two["rows"][i][0]
                .as_str()
                .unwrap()
                .split(' ')
                .nth(1)
                .unwrap()
                .to_string()
        };
        assert_eq!(name(0), name(1));
    }

    #[test]
    fn anonymize_batch_needs_a_seed_and_rows() {
        let e = |s: &str| serde_json::from_str::<Value>(&run_anonymize(s)).unwrap();
        assert!(e(r#"{"rows": ["1 Main St"]}"#)["error"].is_string());
        assert!(e(r#"{"seed": 1}"#)["error"].is_string());
        assert!(e("[]")["error"].is_string());
    }

    #[test]
    fn record_plus_spans() {
        let input = "123 north main street apt 4, Miami FL 33101";
        let v = parsed(input);
        assert_eq!(v["key"], "k6:S|123|N|MAIN|ST||FL|33101");
        assert_eq!(v["usps"]["line1"], "123 N MAIN ST APT 4");
        let got = covered(input, &v);
        assert!(got.contains(&("StreetName".into(), "main".into())));
        assert!(got.contains(&("UnitNumber".into(), "4".into())));
        assert!(got.contains(&("Zip5".into(), "33101".into())));
    }

    #[test]
    fn same_record_as_the_command_line() {
        let input = "21-77 31ST ST, FLUSHING NY 11354";
        let mut v = parsed(input);
        v.as_object_mut().unwrap().remove("spans");
        let a = Parser::new().parse(input).unwrap();
        assert_eq!(v, serde_json::to_value(json::record(&a)).unwrap());
    }

    #[test]
    fn offsets_count_utf16_units_not_bytes() {
        // `É` is two bytes and one unit; the emoji is four bytes and two units.
        let input = "😀 12 CAFÉ ST, ZÜRICH NY 11354";
        let v = parsed(input);
        let got = covered(input, &v);
        // How the parser reads the emoji is not the point; every span after
        // it must still land on the right text.
        assert!(
            got.contains(&("StreetSuffix".into(), "ST".into())),
            "{got:?}"
        );
        assert!(got.contains(&("City".into(), "ZÜRICH".into())), "{got:?}");
        assert!(got.contains(&("Zip5".into(), "11354".into())), "{got:?}");
    }

    #[test]
    fn fields_spans_index_their_own_field() {
        let fields = r#"{"line1": "123 N MAIN ST", "line2": "% JOHN SMITH", "city": "MIAMI", "state": "FL", "zip": "33101"}"#;
        let v: Value = serde_json::from_str(&run_fields(fields)).unwrap();
        assert_eq!(v["key"], "k6:S|123|N|MAIN|ST||FL|33101");
        let by_field = |f: &str, c: &str| {
            v["spans"]
                .as_array()
                .unwrap()
                .iter()
                .find(|s| s["field"] == f && s["component"] == c)
                .cloned()
        };
        let att = by_field("line2", "Attention").unwrap();
        assert_eq!(
            (att["start"].as_u64(), att["end"].as_u64()),
            (Some(0), Some(12))
        );
        let city = by_field("city", "City").unwrap();
        assert_eq!(
            (city["start"].as_u64(), city["end"].as_u64()),
            (Some(0), Some(5))
        );
        assert!(by_field("line1", "StreetName").is_some());
    }

    #[test]
    fn fields_accept_missing_and_null_and_reject_non_objects() {
        let v: Value =
            serde_json::from_str(&run_fields(r#"{"line1": "1 A ST", "city": null}"#)).unwrap();
        assert!(v.get("error").is_none());
        let v: Value = serde_json::from_str(&run_fields("[1]")).unwrap();
        assert_eq!(v["error"], "fields must be a JSON object");
        let v: Value = serde_json::from_str(&run_fields("{}")).unwrap();
        assert_eq!(v["error"], "address input is empty");
    }

    #[test]
    fn a_batch_is_the_parse_file_columns() {
        let v: Value = serde_json::from_str(&run_batch(
            r#"{"mode": "line", "rows": ["123 north main street apt 4, Miami FL 33101", "", "PO BOX 5 ORLANDO FL 32801"]}"#,
        ))
        .unwrap();
        assert_eq!(v["columns"].as_array().unwrap().len(), json::COLUMNS.len());
        let rows = v["rows"].as_array().unwrap();
        assert_eq!(rows.len(), 3);
        assert!(rows[1].is_null());
        let a = Parser::new()
            .parse("123 north main street apt 4, Miami FL 33101")
            .unwrap();
        assert_eq!(rows[0], json!(json::row(&a)));
        let col = |name: &str| json::COLUMNS.iter().position(|c| *c == name).unwrap();
        assert_eq!(rows[0][col("street_number")], "123");
        assert_eq!(rows[2][col("po_box")], "5");
    }

    #[test]
    fn a_batch_of_fields_reads_each_row_as_fields() {
        let v: Value = serde_json::from_str(&run_batch(
            r#"{"mode": "fields", "rows": [["123 N MAIN ST", null, "MIAMI", "FL", "33101"], [null, null, null, null, null], ["1 A ST"]]}"#,
        ))
        .unwrap();
        let rows = v["rows"].as_array().unwrap();
        let f = Fields {
            line1: Some("123 N MAIN ST".into()),
            city: Some("MIAMI".into()),
            state: Some("FL".into()),
            zip: Some("33101".into()),
            ..Fields::default()
        };
        let a = Parser::new().parse_fields(&f).unwrap();
        assert_eq!(rows[0], json!(json::row(&a)));
        assert!(rows[1].is_null());
        assert!(!rows[2].is_null());
    }

    #[test]
    fn a_bad_batch_is_an_error_object() {
        let v: Value = serde_json::from_str(&run_batch("[1]")).unwrap();
        assert!(v["error"].is_string());
        let v: Value = serde_json::from_str(&run_batch(r#"{"mode": "line"}"#)).unwrap();
        assert!(v["error"].is_string());
    }

    #[test]
    fn tag_and_tokens_are_the_command_line_views() {
        let input = "123 N Main St Apt 4, Springfield IL 62704";
        let a = Parser::new().parse(input).unwrap();
        let t: Value = serde_json::from_str(&run_tag(input)).unwrap();
        assert_eq!(t, json::tag_record(input, Some(&a)));
        assert_eq!(t["address_type"], "street");
        assert_eq!(t["tag"]["StreetName"], "Main");
        let k: Value = serde_json::from_str(&run_tokens(input)).unwrap();
        assert_eq!(k, json::usaddress_record(input, &a.to_usaddress_tags()));
        for v in [run_tag(""), run_tokens("  ")] {
            let v: Value = serde_json::from_str(&v).unwrap();
            assert_eq!(v["error"], "address input is empty");
        }
    }

    #[test]
    fn parser_handles_select_free_and_refuse_bad_states() {
        let new = |o: &str| serde_json::from_str::<Value>(&run_parser_new(o)).unwrap();
        assert!(new(r#"{"default_state": "Narnia"}"#)["error"]
            .as_str()
            .unwrap()
            .contains("Narnia"));
        assert!(new(r#"{"default_state": 5}"#)["error"].is_string());
        assert!(new("[]")["error"].is_string());
        let h = new(r#"{"default_state": "FL"}"#)["handle"]
            .as_u64()
            .unwrap() as usize;
        assert!(h > 0);
        let plain = new("{}")["handle"].as_u64().unwrap() as usize;
        assert_ne!(h, plain);

        let input = "12 Oak Cr, Tampa";
        let fl = Parser::with_options(ParseOptions::new().default_state("FL")).unwrap();
        let want = serde_json::to_value(json::record(&fl.parse(input).unwrap())).unwrap();
        assert_eq!(parser_select(h), 1);
        let mut got = parsed(input);
        got.as_object_mut().unwrap().remove("spans");
        assert_eq!(got, want);

        parser_free(h);
        // Freeing the selected parser falls back to the default one; the handle is not reused.
        let mut got = parsed(input);
        got.as_object_mut().unwrap().remove("spans");
        let base =
            serde_json::to_value(json::record(&Parser::new().parse(input).unwrap())).unwrap();
        assert_eq!(got, base);
        assert_ne!(want, base, "the FL hint changes this record");
        assert_eq!(parser_select(h), 0);
        assert_eq!(parser_select(999), 0);
        assert_eq!(parser_select(0), 1);
        assert_ne!(new("{}")["handle"].as_u64().unwrap() as usize, h);
        parser_free(0);
        assert_eq!(parser_select(0), 1);
    }

    #[test]
    fn empty_input_is_an_error_record() {
        let v = parsed("");
        assert_eq!(v["error"], "address input is empty");
        assert!(v.get("spans").is_none());
    }
}
