"""Original hard PythonLoop drills, grouped by the technique practised."""

def populate(add):
    def hard(topic, slug, title, prompt, code, explain, time, space, cases):
        arguments, expected = cases[0]
        example = f"{', '.join(map(repr, arguments))} → {expected!r}"
        add(f'hard-{slug}', title, topic, 'Hard', prompt, code, example,
            explain, time, space, cases)

    hard('Lists', 'missing-positive', 'First missing positive',
         'Find the smallest missing positive integer in linear time and constant extra space. You may reorder the input.', '''
    def solve(nums):
        length = len(nums)
        for index in range(length):
            while 1 <= nums[index] <= length and nums[nums[index] - 1] != nums[index]:
                target = nums[index] - 1
                nums[index], nums[target] = nums[target], nums[index]
        for index, num in enumerate(nums, 1):
            if index != num:
                return index
        return length + 1
    ''', 'Place each useful value in its own slot. The first wrong slot identifies the gap.',
         'O(n)', 'O(1)', [(([3,4,-1,1],),2), (([1,1],),2), (([],),1)])
    hard('Lists', 'reverse-pairs', 'Count reverse pairs',
         'Count pairs of positions where the earlier value is more than twice the later value in O(n log n) time.', '''
    def solve(nums):
        def split(values):
            if len(values) < 2:
                return values, 0
            middle = len(values) // 2
            left, left_pairs = split(values[:middle])
            right, right_pairs = split(values[middle:])
            right_index = 0
            for left_value in left:
                while right_index < len(right) and left_value > 2 * right[right_index]:
                    right_index = right_index + 1
                left_pairs = left_pairs + right_index
            from heapq import merge
            return list(merge(left, right)), left_pairs + right_pairs

        return split(nums)[1]
    ''', 'Count cross-half pairs with one monotone pointer before merging the halves.',
         'O(n log n)', 'O(n)', [(([1,3,2,3,1],),2), (([-5,-5],),1), (([],),0)])
    hard('Searching', 'median-two', 'Median of two sorted lists',
         'Return the median of two sorted lists in logarithmic time. At least one list is nonempty.', '''
    def solve(shorter, longer):
        if len(shorter) > len(longer):
            shorter, longer = longer, shorter
        total = len(shorter) + len(longer)
        half = (total + 1) // 2
        lower_limit, upper_limit = 0, len(shorter)
        while lower_limit <= upper_limit:
            shorter_cut = (lower_limit + upper_limit) // 2
            longer_cut = half - shorter_cut
            shorter_left = shorter[shorter_cut - 1] if shorter_cut else float("-inf")
            shorter_right = shorter[shorter_cut] if shorter_cut < len(shorter) else float("inf")
            longer_left = longer[longer_cut - 1] if longer_cut else float("-inf")
            longer_right = longer[longer_cut] if longer_cut < len(longer) else float("inf")
            if shorter_left > longer_right:
                upper_limit = shorter_cut - 1
            elif longer_left > shorter_right:
                lower_limit = shorter_cut + 1
            else:
                left = max(shorter_left, longer_left)
                return left if total % 2 else (left + min(shorter_right, longer_right)) / 2
    ''', 'Binary-search the cut in the shorter list. The two left partitions must contain half the elements.',
         'O(log(min(m,n) + 1))', 'O(1)', [(([1,3],[2]),2), (([],[2,4]),3), (([1,2],[3,4]),2.5)])
    hard('Searching', 'split-array', 'Minimise the largest block sum',
         'Split a nonempty list of nonnegative integers into block_count nonempty contiguous blocks. Return the smallest possible largest block sum. Assume 1 ≤ block_count ≤ len(nums).', '''
    def solve(nums, block_count):
        lower_limit, upper_limit = max(nums), sum(nums)
        while lower_limit < upper_limit:
            limit = (lower_limit + upper_limit) // 2
            blocks, running = 1, 0
            for value in nums:
                if running + value > limit:
                    blocks = blocks + 1
                    running = 0
                running = running + value
            if blocks <= block_count:
                upper_limit = limit
            else:
                lower_limit = limit + 1
        return lower_limit
    ''', 'Greedily pack maximal blocks for each proposed limit. Feasibility is monotone in the limit.',
         'O(n log(sum(nums) + 1))', 'O(1)', [(([7,2,5,10,8],2),18), (([0,0],2),0), (([1,2,3],1),6)])
    hard('Hash maps', 'equal012', 'Equal counts of three symbols',
         'Given a list containing only 0, 1 and 2, count subarrays in which all three symbols occur equally often.', '''
    def solve(nums):
        counts = [0, 0, 0]
        seen = {(0, 0): 1}
        answer = 0
        for value in nums:
            counts[value] = counts[value] + 1
            key = (counts[1] - counts[0], counts[2] - counts[0])
            answer = answer + seen.get(key, 0)
            seen[key] = seen.get(key, 0) + 1
        return answer
    ''', 'Equal differences at two prefix boundaries mean each symbol increased by the same count.',
         'O(n) expected', 'O(n)', [(([0,1,2,0,1,2],),5), (([0,0],),0), (([],),0)])
    hard('Hash maps', 'anagram-pairs', 'Count anagrammatic substring pairs',
         'Count unordered pairs of distinct nonempty substring occurrences that are anagrams. The string contains only lowercase English letters.', '''
    def solve(text):
        seen = {}
        answer = 0
        for start in range(len(text)):
            counts = [0] * 26
            for end in range(start, len(text)):
                counts[ord(text[end]) - ord("a")] = counts[ord(text[end]) - ord("a")] + 1
                key = tuple(counts)
                answer = answer + seen.get(key, 0)
                seen[key] = seen.get(key, 0) + 1
        return answer
    ''', 'Use the full frequency vector as a collision-free anagram signature.',
         'O(26 n²)', 'O(26 n²)', [(('abba',),4), (('aaaa',),10), (('',),0)])
    hard('Two pointers', 'rainwater', 'Trapping rainwater',
         'Return the total water trapped between unit-width bars of nonnegative integer heights using constant extra space.', '''
    def solve(heights):
        left, right = 0, len(heights) - 1
        left_max = right_max = water = 0
        while left <= right:
            if left_max <= right_max:
                left_max = max(left_max, heights[left])
                water = water + (left_max - heights[left])
                left = left + 1
            else:
                right_max = max(right_max, heights[right])
                water = water + (right_max - heights[right])
                right = right - 1
        return water
    ''', 'The smaller confirmed wall determines the water level on its side.',
         'O(n)', 'O(1)', [(([4,2,0,3,2,5],),9), (([2,0,2],),2), (([],),0)])
    hard('Two pointers', 'shortest-sorted-cut', 'Shortest deletion to sort',
         'Return the minimum number of consecutive elements to remove so the remaining list is nondecreasing.', '''
    def solve(nums):
        length = len(nums)
        if length < 2:
            return 0
        right = length - 1
        while right > 0 and nums[right - 1] <= nums[right]:
            right = right - 1
        if right == 0:
            return 0
        best, left = right, 0
        while left < right:
            while right < length and nums[right] < nums[left]:
                right = right + 1
            best = min(best, right - left - 1)
            left = left + 1
            if left == length or nums[left] < nums[left - 1]:
                break
        return best
    ''', 'Join each sorted prefix to the earliest compatible portion of the sorted suffix.',
         'O(n)', 'O(1)', [(([1,2,3,10,4,2,3,5],),3), (([5,4,3],),2), (([1,2],),0)])
    hard('Sliding window', 'min-window', 'Minimum covering substring',
         'Return the earliest shortest substring of s that contains every character in t with its multiplicity. Return an empty string if no cover exists or t is empty.', '''
    def solve(source, required):
        from collections import Counter
        if not required:
            return ""
        need = Counter(required)
        missing = len(required)
        left = start = 0
        best = len(source) + 1
        for right, char in enumerate(source):
            if need[char] > 0:
                missing = missing - 1
            need[char] = need[char] - 1
            while missing == 0:
                if right - left + 1 < best:
                    best, start = right - left + 1, left
                need[source[left]] = need[source[left]] + 1
                if need[source[left]] > 0:
                    missing = missing + 1
                left = left + 1
        return source[start:start + best] if best <= len(source) else ""
    ''', 'Expand to satisfy all deficits, then shrink until the first required occurrence is lost.',
         'O(|s| + |t|)', 'O(distinct characters)', [(('ADOBECODEBANC','ABC'),'BANC'), (('a','aa'),''), (('abc',''),'')])
    hard('Sliding window', 'exact-distinct', 'Subarrays with exactly k distinct values',
         'Count subarrays with exactly k distinct integers in linear expected time.', '''
    def solve(nums, distinct_count):
        def at_most(limit):
            if limit < 0:
                return 0
            counts = {}
            left = total = 0
            for right, incoming in enumerate(nums):
                counts[incoming] = counts.get(incoming, 0) + 1
                while len(counts) > limit:
                    outgoing = nums[left]
                    counts[outgoing] = counts[outgoing] - 1
                    if not counts[outgoing]:
                        del counts[outgoing]
                    left = left + 1
                total = total + (right - left + 1)
            return total

        return at_most(distinct_count) - at_most(distinct_count - 1)
    ''', 'For each right endpoint, count all valid suffixes of the current window. Subtract windows with too few distinct values.',
         'O(n) expected', 'O(n)', [(([1,2,1,2,3],2),7), (([1,1,1],1),6), (([1],0),0)])
    hard('Common patterns', 'skyline', 'Building skyline',
         'Given buildings [left, right, height] with left < right and positive height, return [position, height] at every visible skyline change in increasing position order.', '''
    def solve(buildings):
        from heapq import heappop, heappush
        events = {}
        for left, right, height in buildings:
            events.setdefault(left, []).append((-height, right))
            events.setdefault(right, [])
        active, result = [], []
        previous = 0
        for position in sorted(events):
            for entry in events[position]:
                heappush(active, entry)
            while active and active[0][1] <= position:
                heappop(active)
            height = -active[0][0] if active else 0
            if height != previous:
                result.append([position, height])
                previous = height
        return result
    ''', 'Sweep all endpoints and lazily remove expired buildings from the height heap.',
         'O(n log n)', 'O(n)', [(([[0,2,3],[1,4,2]],),[[0,3],[2,2],[4,0]]), (([[0,2,2],[2,3,2]],),[[0,2],[3,0]]), (([],),[])])
    hard('Common patterns', 'flight-route', 'Lexicographically smallest itinerary',
         'Use every directed ticket once starting at JFK. Return the lexicographically smallest complete airport sequence. A valid itinerary is guaranteed.', '''
    def solve(tickets):
        graph = {}
        for start, end in sorted(tickets, reverse=True):
            graph.setdefault(start, []).append(end)
        stack, itinerary = ["JFK"], []
        while stack:
            airport = stack[-1]
            if graph.get(airport):
                stack.append(graph[airport].pop())
            else:
                itinerary.append(stack.pop())
        return list(reversed(itinerary))
    ''', 'Hierholzer’s algorithm commits vertices from dead ends backward while taking the smallest available edge.',
         'O(n log n)', 'O(n)', [(([['JFK','KUL'],['JFK','NRT'],['NRT','JFK']],),['JFK','NRT','JFK','KUL']), (([],),['JFK'])])
    hard('Stacks', 'histogram', 'Largest histogram rectangle',
         'Find the maximum rectangle area formed by consecutive unit-width histogram bars.', '''
    def solve(heights):
        stack, best = [], 0
        for index, height in enumerate(heights + [0]):
            start = index
            while stack and stack[-1][1] > height:
                start, old = stack.pop()
                best = max(best, old * (index - start))
            stack.append((start, height))
        return best
    ''', 'A lower bar closes rectangles whose height is above it. Carry the earliest reusable start forward.',
         'O(n)', 'O(n)', [(([2,1,5,6,2,3],),10), (([2,2],),4), (([],),0)])
    hard('Stacks', 'valid-parens', 'Longest valid parentheses',
         'Return the length of the longest contiguous well-formed substring of a string of parentheses.', '''
    def solve(parentheses):
        stack, best = [-1], 0
        for index, char in enumerate(parentheses):
            if char == "(":
                stack.append(index)
            else:
                stack.pop()
                if stack:
                    best = max(best, index - stack[-1])
                else:
                    stack.append(index)
        return best
    ''', 'Keep unmatched open indices and the last invalid closing index as boundaries.',
         'O(n)', 'O(n)', [((')()())',),4), (('()(())',),6), (('',),0)])
    hard('Dynamic programming', 'balloons', 'Burst balloons',
         'Burst all balloons to maximise coins. A burst earns the product of that balloon and its current neighbours, with missing neighbours valued at 1. Values are nonnegative.', '''
    def solve(nums):
        values = [1] + nums + [1]
        boundary_count = len(values)
        best_interval_coins = [[0] * boundary_count for _ in range(boundary_count)]
        for width in range(2, boundary_count):
            for left in range(boundary_count - width):
                right = left + width
                best_interval_coins[left][right] = max(
                    best_interval_coins[left][last] + best_interval_coins[last][right]
                    + values[left] * values[last] * values[right]
                    for last in range(left + 1, right)
                )
        return best_interval_coins[0][-1]
    ''', 'Pick the last balloon in each interval so its neighbours are known.',
         'O(n³)', 'O(n²)', [(([3,1,5,8],),167), (([],),0), (([5],),5)])
    hard('Dynamic programming', 'distinct-subseq', 'Count matching subsequences',
         'Count subsequences of s that equal t. Choices with different source indices count separately.', '''
    def solve(source, target):
        prefix_match_counts = [1] + [0] * len(target)
        for char in source:
            for prefix_length in range(len(target), 0, -1):
                if target[prefix_length - 1] == char:
                    prefix_match_counts[prefix_length] = prefix_match_counts[prefix_length] + (prefix_match_counts[prefix_length - 1])
        return prefix_match_counts[-1]
    ''', 'Update target prefixes from right to left so one source character cannot be reused.',
         'O(|s| × |t|)', 'O(|t|)', [(('rabbbit','rabbit'),3), (('babgbag','bag'),5), (('abc',''),1)])
    hard('Recursion', 'nested-decode', 'Decode nested repeats',
         'Expand a well-formed expression of lowercase letters and positive repeat counts followed by brackets. Counts may have multiple digits.', '''
    def solve(expression):
        cursor = 0

        def parse():
            nonlocal cursor
            parts = []
            while cursor < len(expression) and expression[cursor] != "]":
                if expression[cursor].isdigit():
                    start = cursor
                    while expression[cursor].isdigit():
                        cursor = cursor + 1
                    count = int(expression[start:cursor])
                    cursor = cursor + 1
                    inner = parse()
                    cursor = cursor + 1
                    parts.append(inner * count)
                else:
                    parts.append(expression[cursor])
                    cursor = cursor + 1
            return "".join(parts)

        return parse()
    ''', 'Each recursive call consumes exactly one bracketed region using a shared input cursor.',
         'O(n + total expanded size across calls)', 'O(n + output)', [(('3[a2[c]]',),'accaccacc'), (('12[x]y',),'xxxxxxxxxxxxy'), (('',),'')])
    hard('Recursion', 'tree-max-path', 'Maximum path sum in a binary tree',
         'A nonempty tree is encoded as (value, left, right), with None for a missing child. Return the maximum sum along any nonempty simple path.', '''
    def solve(tree):
        best = float("-inf")

        def gain(node):
            nonlocal best
            if node is None:
                return 0
            value, left, right = node
            left_gain, right_gain = max(0, gain(left)), max(0, gain(right))
            best = max(best, value + left_gain + right_gain)
            return value + max(left_gain, right_gain)

        gain(tree)
        return best
    ''', 'Return a one-branch gain to the parent, but allow two branches in paths that peak at this node.',
         'O(n)', 'O(height)', [(((-10,(9,None,None),(20,(15,None,None),(7,None,None))),),42), (((-3,None,None),),-3)])
    hard('Recursion', 'expression-results', 'All parenthesised expression results',
         'Given a nonempty list of integers and a list of one fewer operators (+, −, *; subtraction uses "-"), return sorted results from all full parenthesisations, preserving duplicates.', '''
    def solve(nums, operators):
        from functools import cache
        from operator import add, sub, mul
        apply = {"+": add, "-": sub, "*": mul}

        @cache
        def results(left, right):
            if right - left == 1:
                return [nums[left]]
            out = []
            for cut in range(left + 1, right):
                operation = apply[operators[cut - 1]]
                for left_result in results(left, cut):
                    for right_result in results(cut, right):
                        out.append(operation(left_result, right_result))
            return out

        return sorted(results(0, len(nums)))
    ''', 'Every possible outermost operator splits the expression into two independent recursive ranges.',
         'Exponential in operand count', 'Exponential in operand count', [(([2,3,4,5],['*','-','*']),[-34,-14,-10,-10,10]), (([9],[]),[9])])
    hard('Backtracking', 'queens', 'Count N-Queens placements',
         'Return how many ways board_size queens can be placed on a board_size × board_size board so no pair attacks. Count one empty placement when board_size is zero.', '''
    def solve(board_size):
        used_columns = set()
        used_down_diagonals = set()
        used_up_diagonals = set()

        def place(row):
            if row == board_size:
                return 1

            count = 0
            for column in range(board_size):
                down_diagonal = row - column
                up_diagonal = row + column
                if column in used_columns:
                    continue
                if down_diagonal in used_down_diagonals:
                    continue
                if up_diagonal in used_up_diagonals:
                    continue

                used_columns.add(column)
                used_down_diagonals.add(down_diagonal)
                used_up_diagonals.add(up_diagonal)
                count = count + place(row + 1)
                used_columns.remove(column)
                used_down_diagonals.remove(down_diagonal)
                used_up_diagonals.remove(up_diagonal)
            return count

        return place(0)
    ''', 'Try a safe column in each row. Squares on the same diagonal share row minus column or row plus column. Undo each placement after counting its branch.',
         'O(n × n!) upper bound', 'O(n)', [((4,),2), ((8,),92), ((2,),0), ((0,),1)])
    hard('Backtracking', 'partition-group_count', 'Partition into equal-sum groups',
         'Determine whether positive integers can be partitioned into group_count nonempty groups of equal sum. Assume 1 ≤ group_count ≤ len(nums).', '''
    def solve(nums, group_count):
        total = sum(nums)
        target = total // group_count
        remainder = total % group_count
        values = sorted(nums, reverse=True)
        if remainder or values[0] > target:
            return False
        groups = [0] * group_count

        def place(value_index):
            if value_index == len(values):
                return True
            tried = set()
            for group_index, total in enumerate(groups):
                if total in tried or total + values[value_index] > target:
                    continue
                tried.add(total)
                groups[group_index] = groups[group_index] + values[value_index]
                if place(value_index + 1):
                    return True
                groups[group_index] = groups[group_index] - values[value_index]
            return False

        return place(0)
    ''', 'Place heavy elements first and skip equivalent bucket states at each depth.',
         'O(kⁿ) worst case', 'O(nk) worst case', [(([4,3,2,3,5,2,1],4),True), (([1,2,3,4],3),False), (([2,2,2,2,3,4,5],4),False)])
    hard('Backtracking', 'add-operators', 'Insert operators to hit a target',
         'Insert +, -, or * between some digits of a nonempty digit string. Return all expressions evaluating to target in lexicographic order. No multi-digit operand may start with zero.', '''
    def solve(digits, target):
        results = []

        def choose(digit_index, expression, value, last):
            if digit_index == len(digits):
                if value == target:
                    results.append(expression)
                return
            for end in range(digit_index + 1, len(digits) + 1):
                if end > digit_index + 1 and digits[digit_index] == "0":
                    break
                part = digits[digit_index:end]
                num = int(part)
                if digit_index == 0:
                    choose(end, part, num, num)
                else:
                    choose(end, expression + "+" + part, value + num, num)
                    choose(end, expression + "-" + part, value - num, -num)
                    product = last * num
                    choose(end, expression + "*" + part, value - last + product, product)

        choose(0, "", 0, 0)
        return sorted(results)
    ''', 'Track the last signed term so multiplication can replace it without evaluating the whole expression.',
         'Exponential in digit count', 'O(n²) stack plus output', [(('123',6),['1*2*3','1+2+3']), (('105',5),['1*0+5','10-5']), (('00',0),['0*0','0+0','0-0'])])
