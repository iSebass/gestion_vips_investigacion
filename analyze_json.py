import json
import os
import sys

def summarize_json_structure(filepath, max_depth=2):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        def _get_structure(obj, current_depth):
            if current_depth > max_depth:
                return "..."
            if isinstance(obj, dict):
                return {k: _get_structure(v, current_depth + 1) for k, v in list(obj.items())[:5]} # limit to 5 keys for brevity
            elif isinstance(obj, list):
                if len(obj) > 0:
                    return f"List of [{_get_structure(obj[0], current_depth + 1)}]"
                return "Empty List"
            else:
                return type(obj).__name__

        print(f"--- Structure of {filepath} ---")
        print(json.dumps(_get_structure(data, 0), indent=2))
        print("\n" + "="*50 + "\n")
        
    except Exception as e:
        print(f"Error processing {filepath}: {e}")

summarize_json_structure("informacion_grupos_uceva/grupos_uceva.json", max_depth=3)
summarize_json_structure("informacion_grupos_uceva/COL0017905.json", max_depth=2)
